import os
import time
import base64
from google import genai
from google.genai import types
import io
from dotenv import load_dotenv

# --- CONFIGURATION ---
# 1. API SETUP
# Ensure you have set this env var, or replace with actual key string
load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY") 

# 2. MODEL SELECTION
# Use 'gemini-1.5-pro' if gemini-3 is not yet available to your key
VISION_MODEL_ID = "gemini-3-pro-preview" 
# Use 'imagen-3.0-generate-001' if the preview model fails
IMAGE_MODEL_ID = "gemini-3-pro-image-preview"

# 3. DIRECTORIES
INPUT_FOLDER = "real_images_1k"
OUTPUT_FOLDER = "ai_images_1k"
PROMPT_LOG_FILE = "image_prompts_log.txt"

# 4. SYSTEM PROMPT (Your specific reverse engineering prompt)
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

# --- MAIN SCRIPT ---

def process_images():
    client = genai.Client(api_key=API_KEY)

    # Create output directory
    if not os.path.exists(OUTPUT_FOLDER):
        os.makedirs(OUTPUT_FOLDER)

    # Get list of images
    image_files = [f for f in os.listdir(INPUT_FOLDER) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
    total_images = len(image_files)
    
    print(f"Found {total_images} images to process.")

    for index, filename in enumerate(image_files):
        file_path = os.path.join(INPUT_FOLDER, filename)
        
        print(f"\n--- Processing {index + 1}/{total_images}: {filename} ---")
        
        try:
            # STEP 1: UPLOAD FILE FOR VISION ANALYSIS
            # We upload to the File API for better handling of high-res inputs
            sample_file = client.files.upload(file=file_path)
            
            # Wait for file to be active (usually instant for images)
            while sample_file.state.name == "PROCESSING":
                print("Waiting for file processing...")
                sample_file = client.files.get(name=sample_file.name)

            # STEP 2: GENERATE DESCRIPTION (VISION)
            # We send the image file + your reverse prompt
            response = client.models.generate_content(
                model=VISION_MODEL_ID,
                contents=[sample_file, REVERSE_PROMPT_TEXT]
            )
            
            ai_prompt = response.text.strip()
            print(f"Generated Prompt: {ai_prompt[:100]}...") # Print first 100 chars
            
            # Save prompt to log for your records
            with open(PROMPT_LOG_FILE, "a") as log:
                log.write(f"[{filename}]\n{ai_prompt}\n\n")

            # STEP 3: GENERATE IMAGE (IMAGEN/GEMINI IMAGE)
            # Generate the AI Clone based on the description
            image_response = client.models.generate_content(
                model=IMAGE_MODEL_ID,
                contents=ai_prompt,
                config=types.GenerateContentConfig(
                response_modalities=['Text', 'Image'],
            image_config=types.ImageConfig(
                image_size="1K"
            ),
    )
            )

            for part in image_response.parts:
                if part.text is not None:
                    print(part.text)
                elif image:= part.as_image():
                    output_filename = f"ai_clone_{filename.split('.')[0]}.png"
                    output_path = os.path.join(OUTPUT_FOLDER, output_filename)
                    image.save(output_path)
                    print(f"Saved AI Clone to: {output_path}")

            # STEP 5: CLEANUP
            # Delete the uploaded file from Gemini to keep your cloud storage clean
            client.files.delete(name=sample_file.name)

        except Exception as e:
            print(f"FAILED on {filename}: {e}")
            # Continue to next image even if one fails
            continue

    print("\nBatch processing complete!")

if __name__ == "__main__":
    process_images()