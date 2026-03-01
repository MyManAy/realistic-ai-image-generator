import requests
import os
import time
from dotenv import load_dotenv



# --- CONFIGURATION ---
load_dotenv()

SECRET_KEY = os.getenv("UNSPLASH_SECRET_KEY") 
ACCESS_KEY = os.getenv("UNSPLASH_ACCESS_KEY") 

# --- HELPER FUNCTION ---
def get_unique_folder_name(base_name):
    if not os.path.exists(base_name):
        return base_name
    counter = 2
    while True:
        new_name = f"{base_name}-{counter}"
        if not os.path.exists(new_name):
            return new_name
        counter += 1

BASE_FOLDER_NAME = 'real_images_1k'
FOLDER_NAME = get_unique_folder_name(BASE_FOLDER_NAME)
HISTORY_FILE = 'downloaded_ids.txt' # File to store IDs across all runs
TOTAL_IMAGES = 100
BATCH_SIZE = 30 

# Create directory if it doesn't exist
if not os.path.exists(FOLDER_NAME):
    os.makedirs(FOLDER_NAME)

# Load existing history
existing_ids = set()
if os.path.exists(HISTORY_FILE):
    with open(HISTORY_FILE, 'r') as f:
        # Read lines and strip whitespace
        existing_ids = set(line.strip() for line in f)

def download_images():
    count = 0
    
    # Open history file in append mode
    with open(HISTORY_FILE, 'a') as history:
        
        # Use a while loop because we don't know how many requests 
        # we need (due to skipping duplicates)
        while count < TOTAL_IMAGES:
            
            # Fetch a batch
            url = f"https://api.unsplash.com/photos/random?client_id={ACCESS_KEY}&count={BATCH_SIZE}"
            response = requests.get(url)
            
            if response.status_code != 200:
                print(f"Error: {response.status_code} - {response.text}")
                # If we hit a rate limit, wait a bit and try again, or break
                if response.status_code == 403:
                    print("Rate limit likely hit.")
                    break
                time.sleep(5)
                continue
                
            data = response.json()
            
            for photo in data:
                if count >= TOTAL_IMAGES:
                    break
                
                img_id = photo['id']
                
                # --- DUPLICATE CHECK ---
                if img_id in existing_ids:
                    print(f"Skipping duplicate ID: {img_id}")
                    continue

                # Process Download
                raw_url = photo['urls']['raw']
                download_url = f"{raw_url}&w=1000&fit=max&q=80"
                file_name = f"{FOLDER_NAME}/image_{count+1}_{img_id}.jpg"
                
                try:
                    img_data = requests.get(download_url).content
                    with open(file_name, 'wb') as handler:
                        handler.write(img_data)
                    
                    print(f"Downloaded {file_name}")
                    
                    # Add to set and write to file immediately
                    existing_ids.add(img_id)
                    history.write(f"{img_id}\n")
                    count += 1
                    
                except Exception as e:
                    print(f"Failed to download {img_id}: {e}")

            # Be nice to the API
            time.sleep(1)

    print(f"Successfully downloaded {count} new unique images.")

if __name__ == "__main__":
    download_images()