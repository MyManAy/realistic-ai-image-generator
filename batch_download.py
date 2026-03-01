import os
import json
import base64
from google import genai
from dotenv import load_dotenv

# --- CONFIGURATION ---
load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY") 
# --- HELPER FUNCTION ---
def get_unique_folder_name(base_name):
    """
    Checks if base_name exists. If so, checks base_name-2, base_name-3,
    etc., until it finds a name that is available.
    """
    if not os.path.exists(base_name):
        return base_name
    
    counter = 2
    while True:
        new_name = f"{base_name}-{counter}"
        if not os.path.exists(new_name):
            return new_name
        counter += 1

BASE_FOLDER_NAME = 'ai_images_1k'
OUTPUT_FOLDER = get_unique_folder_name(BASE_FOLDER_NAME)

def download_batch_images():
    client = genai.Client(api_key=API_KEY)

    # 1. Get the Job ID from the specific image file
    try:
        with open("current_batch_image_id.txt", "r") as f:
            job_name = f.read().strip()
    except FileNotFoundError:
        print("Error: 'current_batch_image_id.txt' not found. Run the creation script first.")
        return

    # 2. Check Status
    print(f"Checking status for job: {job_name}...")
    job = client.batches.get(name=job_name)
    
    # Handle various states
    if job.state == "JOB_STATE_FAILED":
        print(f"Job Failed. Error: {job.error}")
        return
    elif job.state == "JOB_STATE_CANCELLED" or job.state == "JOB_STATE_EXPIRED":
        print("Job was cancelled or expired.")
        return
    elif job.state != "JOB_STATE_SUCCEEDED":
        print(f"Job is currently: {job.state}")
        print("Please wait a few minutes and run this script again.")
        return

    # 3. Job is Done -> Download Results
    print("Job Succeeded! Downloading results file...")
    
    # Create output directory
    if not os.path.exists(OUTPUT_FOLDER):
        os.makedirs(OUTPUT_FOLDER)

    # Download the JSONL file containing the image data
    result_file_name = job.dest.file_name
    content_bytes = client.files.download(file=result_file_name)
    
    # 4. Parse JSONL and Save Images
    lines = content_bytes.decode('utf-8').splitlines()
    print(f"Processing {len(lines)} results...")
    
    success_count = 0

    for line in lines:
        if not line: continue
        
        try:
            result = json.loads(line)
            
            # Use the 'key' we sent to identify the file (e.g., "image_01.jpg")
            original_filename = result.get('key', result.get('custom_id'))
            
            # Check for generation errors (Safety filters, etc.)
            if 'error' in result:
                print(f"Error generating clone for {original_filename}: {result['error']}")
                continue

            # Navigate the JSON structure to find the image data
            # Structure: response -> candidates -> content -> parts -> inlineData
            candidates = result.get('response', {}).get('candidates', [])
            
            if not candidates:
                print(f"No candidates returned for {original_filename}")
                continue
            
            parts = candidates[0].get('content', {}).get('parts', [])
            
            image_found = False
            for part in parts:
                if 'inlineData' in part:
                    # Found the image!
                    mime_type = part['inlineData']['mimeType'] # e.g. "image/png"
                    b64_data = part['inlineData']['data']
                    
                    # Decode Base64 to binary
                    image_data = base64.b64decode(b64_data)
                    
                    # Construct new filename (e.g., "image_01.jpg" -> "ai_clone_image_01.png")
                    base_name = os.path.splitext(original_filename)[0]
                    save_filename = f"ai_clone_{base_name}.png"
                    save_path = os.path.join(OUTPUT_FOLDER, save_filename)
                    
                    # Write to disk
                    with open(save_path, "wb") as img_file:
                        img_file.write(image_data)
                    
                    print(f"Saved: {save_path}")
                    image_found = True
                    success_count += 1
                    break # Stop checking parts once image is found
            
            if not image_found:
                print(f"Generated content for {original_filename} contained text but no image.")

        except Exception as e:
            print(f"Failed to process a result line: {e}")

    print(f"\n--- Batch Complete ---")
    print(f"Successfully saved {success_count} AI clones to '{OUTPUT_FOLDER}'")

if __name__ == "__main__":
    download_batch_images()