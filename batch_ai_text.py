import os
import sys
import time
import json
from google import genai
from google.genai import types
from dotenv import load_dotenv

# --- CONFIGURATION ---
load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY") 
def find_latest_input_folder():
    base_name = "real_images_1k"
    max_index = 0
    latest_folder = None

    for item in os.listdir('.'):
        if os.path.isdir(item) and item.startswith(base_name):
            index = 0
            if item == base_name:
                index = 1
            elif item.startswith(base_name + "-"):
                try:
                    index = int(item.split("-")[-1])
                except ValueError:
                    continue
            
            if index > max_index:
                max_index = index
                latest_folder = item

    if latest_folder is None:
        print("Error: No 'real_images_1k' folders found.")
        sys.exit(1)

    # Check for corresponding ai_images folder
    ai_folder = latest_folder.replace("real", "ai", 1)
    
    if os.path.exists(ai_folder):
        print(f"Stop: The output folder '{ai_folder}' already exists for input '{latest_folder}'.")
        sys.exit(0)

    return latest_folder

INPUT_FOLDER = find_latest_input_folder()

# Note: Use gemini-1.5-pro for Batch as it is currently the most stable for Batch API.
# If gemini-3-pro-preview supports batching on your key, you can swap it here.
VISION_MODEL_ID = "gemini-3-pro-preview" 

# Your System Prompt
REVERSE_PROMPT_TEXT = """
Role & Objective:
You are an expert photographer and a senior AI prompt engineer specializing in "photorealism" and "reverse prompting." Your goal is to analyze the attached image and write a precise text-to-image prompt that will cause an AI model to generate a clone so realistic it is indistinguishable from this original photo.

Analysis Guidelines:
Subject: Describe the subject with extreme physical specificity (age, skin texture, clothing fabric, exact facial expression).
Technical Specs: Estimate the likely camera gear used. Specify the camera (e.g., "Canon EOS R5"), the lens (e.g., "85mm portrait lens"), the aperture, and ISO.
Lighting & Atmosphere: Describe the light source, color temperature, and atmospheric conditions.
Imperfections (CRITICAL): Explicitly prompt for flaws like "film grain," "motion blur," "chromatic aberration," "skin pores," "flyaway hairs," or "sensor noise."

Output Format:
Provide only the final prompt string below, formatted for high-end diffusion models. Do not include conversational filler.
Prompt Structure to Use:[Subject Description] + [Environment/Context] + [Lighting & Color Palette] + [Camera Angle & Composition] + [Technical Camera Settings] + [Texture & Imperfections]
"""

def create_batch_job():
    client = genai.Client(api_key=API_KEY)
    
    print(f"--- Step 1: Uploading images from {INPUT_FOLDER} ---")
    
    image_files = [f for f in os.listdir(INPUT_FOLDER) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
    jsonl_entries = []

    # 1. Upload Images & Prepare JSONL Entries
    for index, filename in enumerate(image_files):
        file_path = os.path.join(INPUT_FOLDER, filename)
        
        # Upload the actual image file to Gemini first
        print(f"Uploading {index+1}/{len(image_files)}: {filename}")
        file_ref = client.files.upload(file=file_path)
        
        # Wait for processing (usually instant for images)
        while file_ref.state.name == "PROCESSING":
            time.sleep(0.5)
            file_ref = client.files.get(name=file_ref.name)

        # 2. Construct the Request Dictionary (The Fix)
        # Instead of types.BatchJobRequest, we build a dictionary matching the JSONL spec
        entry = {
            "key": filename, # This helps us match results later
            "request": {
                "contents": [
                    {
                        "parts": [
                            {"text": REVERSE_PROMPT_TEXT},
                            {
                                "file_data": {
                                    "file_uri": file_ref.uri,
                                    "mime_type": file_ref.mime_type
                                }
                            }
                        ]
                    }
                ]
            }
        }
        jsonl_entries.append(entry)

    # 3. Write requests to a local .jsonl file
    jsonl_filename = "batch_requests.jsonl"
    print(f"\n--- Step 2: Creating {jsonl_filename} ---")
    with open(jsonl_filename, "w") as f:
        for entry in jsonl_entries:
            f.write(json.dumps(entry) + "\n")

    # 4. Upload the JSONL file to Gemini
    print(f"--- Step 3: Uploading Batch Input File ---")
    batch_input_file = client.files.upload(
        file=jsonl_filename, 
        config={'mime_type': 'application/json'} # <--- Explicitly set MIME type
    )

    # 5. Submit the Batch Job
    print(f"--- Step 4: Submitting Batch Job ---")
    job = client.batches.create(
        model=VISION_MODEL_ID,
        src=batch_input_file.name, # We pass the uploaded file name
        config={
            'display_name': "image_reverse_prompting_job",
        },
    )

    print(f"\nBatch Job Created Successfully!")
    print(f"Job Name: {job.name}")
    print(f"Status: {job.state}")
    
    # Save job name to a file for the retrieval script
    with open("current_batch_id.txt", "w") as f:
        f.write(job.name)

if __name__ == "__main__":
    create_batch_job()