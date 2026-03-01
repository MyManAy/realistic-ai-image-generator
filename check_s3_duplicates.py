import os
import re
import boto3
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

BUCKET_NAME = os.getenv('AWS_BUCKET_NAME')
REGION = os.getenv('AWS_REGION')

# --- CONFIGURATION ---
# Set to False to actually delete files. Set to True to just print them.
DRY_RUN = False 
# ---------------------

# Initialize S3 client
s3_client = boto3.client(
    's3',
    region_name=REGION,
    aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
    aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY')
)

def extract_id(filename):
    """Extracts numeric ID from filename."""
    match = re.search(r'image_(\d+)_(.+)', filename)
    if match:
        return match.group(2)
    return None

def list_s3_folders(bucket):
    """Lists top-level folders (prefixes) in the bucket."""
    folders = []
    paginator = s3_client.get_paginator('list_objects_v2')
    for page in paginator.paginate(Bucket=bucket, Delimiter='/'):
        if 'CommonPrefixes' in page:
            for prefix_obj in page['CommonPrefixes']:
                folders.append(prefix_obj['Prefix'].rstrip('/'))
    return folders

def list_s3_files(bucket, prefix):
    """Lists all files in a specific prefix (folder)."""
    files = []
    paginator = s3_client.get_paginator('list_objects_v2')
    
    # Ensure prefix ends with / for the search
    search_prefix = prefix if prefix.endswith('/') else prefix + '/'
    
    for page in paginator.paginate(Bucket=bucket, Prefix=search_prefix):
        if 'Contents' in page:
            for obj in page['Contents']:
                key = obj['Key']
                if key == search_prefix:
                    continue
                files.append(key)
    return files

def delete_s3_object(bucket, key):
    """Deletes an object from S3."""
    try:
        s3_client.delete_object(Bucket=bucket, Key=key)
        print(f"   [SUCCESS] Deleted: {key}")
    except Exception as e:
        print(f"   [ERROR] Failed to delete {key}: {e}")

def check_duplicates():
    if not BUCKET_NAME:
        print("Error: AWS_BUCKET_NAME not found in .env")
        return

    mode = "DRY RUN (No files will be deleted)" if DRY_RUN else "LIVE MODE (Files WILL be deleted)"
    print(f"Scanning bucket: {BUCKET_NAME} in {mode}...")

    # 1. Get all folders
    all_folders = list_s3_folders(BUCKET_NAME)
    
    real_folders = sorted([f for f in all_folders if f.startswith('real_images_1k')])
    ai_folders = sorted([f for f in all_folders if f.startswith('ai_images_1k')])

    seen_real_ids = set()
    seen_ai_ids = set()
    
    duplicates_found = 0

    # Check Real Images
    print(f"\n--- Checking Real Images in folders: {real_folders} ---")
    for folder in real_folders:
        print(f"Scanning {folder}...")
        files = list_s3_files(BUCKET_NAME, folder)
        for key in files:
            filename = os.path.basename(key)
            img_id = extract_id(filename)
            
            if img_id is not None:
                if img_id in seen_real_ids:
                    if DRY_RUN:
                        print(f"[DRY RUN] Would delete: {key} (ID: {img_id})")
                    else:
                        print(f"[DUPLICATE] Deleting: {key} (ID: {img_id})...")
                        delete_s3_object(BUCKET_NAME, key)
                    duplicates_found += 1
                else:
                    seen_real_ids.add(img_id)

    # Check AI Images
    print(f"\n--- Checking AI Images in folders: {ai_folders} ---")
    for folder in ai_folders:
        print(f"Scanning {folder}...")
        files = list_s3_files(BUCKET_NAME, folder)
        for key in files:
            filename = os.path.basename(key)
            img_id = extract_id(filename)
            
            if img_id is not None:
                if img_id in seen_ai_ids:
                    if DRY_RUN:
                        print(f"[DRY RUN] Would delete: {key} (ID: {img_id})")
                    else:
                        print(f"[DUPLICATE] Deleting: {key} (ID: {img_id})...")
                        delete_s3_object(BUCKET_NAME, key)
                    duplicates_found += 1
                else:
                    seen_ai_ids.add(img_id)

    print(f"\nTotal duplicates processed: {duplicates_found}")

if __name__ == "__main__":
    check_duplicates()