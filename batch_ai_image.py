import os
import time
import json
from google import genai
from google.genai import types
from PIL import Image
import io
from dotenv import load_dotenv

# --- CONFIGURATION ---
load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY") 
IMAGE_MODEL_ID = "gemini-3-pro-image-preview" 

def create_image_gen_batch():
    client = genai.Client(api_key=API_KEY)

    # 1. Get the results from the PREVIOUS Batch Job (The Vision/Description Job)
    try:
        with open("current_batch_id.txt", "r") as f:
            vision_job_id = f.read().strip()
    except FileNotFoundError:
        print("Error: Could not find 'current_batch_id.txt'. Run the previous script first.")
        return

    print(f"--- Step 1: Retrieving Text Descriptions from Job {vision_job_id} ---")
    vision_job = client.batches.get(name=vision_job_id)
    if vision_job.state == "JOB_STATE_FAILED" or vision_job.state == "JOB_STATE_CANCELLED" or vision_job.state == "JOB_STATE_EXPIRED":
        print(f"Previous job has {vision_job.state}. Please run the previous script first.")
        return
    if vision_job.state != "JOB_STATE_SUCCEEDED":
        print(f"Previous job is still {vision_job.state}. Please wait.")
        return

    # Download the JSONL file containing the descriptions
    result_file_name = vision_job.dest.file_name
    content_bytes = client.files.download(file=result_file_name)
    # Parse the JSONL content
    vision_results = [json.loads(line) for line in content_bytes.decode('utf-8').splitlines() if line]

    # 2. Construct the NEW Batch Request (Text -> Image)
    print(f"--- Step 2: Creating Image Generation Requests ---")
    image_batch_requests = []

    for item in vision_results:
        # The 'custom_id' matches the original filename (e.g., "image_01.jpg")
        original_filename = item['key'] 
        
        # Extract the generated description
        try:
            # Note: Adjust path if your previous output structure differs
            prompt_text = item['response']['candidates'][0]['content']['parts'][0]['text']
        except (KeyError, IndexError):
            print(f"Skipping {original_filename}: Could not parse prompt.")
            continue

        # Build the request for the Image Model
        # CRITICAL: We use 'generation_config' with 'response_modalities'
        req_entry = {
            "key": original_filename,
            "request": {
                "contents": [{"parts": [{"text": prompt_text}]}],
                "generation_config": {
                    "response_modalities": ["TEXT", "IMAGE"], # <--- The Magic Line
                }
            }
        }
        image_batch_requests.append(req_entry)

    # 3. Write to JSONL
    json_file_path = 'batch_image_gen_requests.jsonl'
    with open(json_file_path, 'w') as f:
        for req in image_batch_requests:
            f.write(json.dumps(req) + '\n')

    # 4. Upload and Submit
    print(f"--- Step 3: Submitting {len(image_batch_requests)} Image Gen Requests ---")
    
    batch_input_file = client.files.upload(
        file=json_file_path,
        config={'mime_type': 'application/json'}
    )

    image_job = client.batches.create(
        model=IMAGE_MODEL_ID,
        src=batch_input_file.name,
        config={'display_name': 'full_scale_image_gen_100'}
    )

    print(f"Image Generation Batch Started!")
    print(f"Job ID: {image_job.name}")

    # Overwrite the ID file so the next script knows which job to download
    with open("current_batch_image_id.txt", "w") as f:
        f.write(image_job.name)

if __name__ == "__main__":
    create_image_gen_batch()