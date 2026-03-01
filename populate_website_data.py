import os
import json
import re
import boto3
from urllib.parse import quote
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

BUCKET_NAME = os.getenv('AWS_BUCKET_NAME')
REGION = os.getenv('AWS_REGION')
OUTPUT_FILE = "real-or-ai/src/data/images.json"

# Initialize S3 client
s3_client = boto3.client(
    's3',
    region_name=REGION,
    aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
    aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY')
)

def generate_s3_url(bucket, region, key):
    """Generates the public URL for an S3 object."""
    # Split key into parts to encode them individually if needed, 
    # but typically just quoting the whole key (excluding slashes) is safer or just the filename.
    # However, standard S3 URLs are usually: https://bucket.s3.region.amazonaws.com/key
    # We'll use quote on the key but ensure slashes are kept safe.
    safe_key = quote(key)
    return f"https://{bucket}.s3.{region}.amazonaws.com/{safe_key}"

def extract_id(filename):
    """Extracts numeric ID from filename."""
    match = re.search(r'image_(\d+)_', filename)
    if match:
        return int(match.group(1))
    return 0

def list_s3_folders(bucket):
    """Lists top-level folders (prefixes) in the bucket."""
    folders = []
    paginator = s3_client.get_paginator('list_objects_v2')
    # Use Delimiter to simulate folders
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
                # Skip the folder placeholder itself if it exists
                if key == search_prefix:
                    continue
                files.append(key)
    return files

def process_batch(real_folder, ai_folder):
    """
    Returns a list of pairs for ONE batch.
    real_folder and ai_folder are S3 prefixes (e.g., 'real_images_1k').
    """
    pairs = []
    
    # 1. Index AI files for fast lookup
    # Map: filename -> full_s3_key
    ai_files_map = {}
    ai_keys = list_s3_files(BUCKET_NAME, ai_folder)
    
    for key in ai_keys:
        filename = os.path.basename(key)
        ai_files_map[filename] = key

    # 2. Scan Real files
    real_keys = list_s3_files(BUCKET_NAME, real_folder)
    
    print(f"   -> Processing Batch: '{real_folder}' ({len(real_keys)} files)")

    for real_key in real_keys:
        real_filename = os.path.basename(real_key)
        
        # Match Logic: real "image_1..." -> ai "ai_clone_image_1..."
        name_no_ext = os.path.splitext(real_filename)[0]
        expected_ai_prefix = f"ai_clone_{name_no_ext}"
        
        ai_match_key = None
        for ai_name, ai_full_key in ai_files_map.items():
            if ai_name.startswith(expected_ai_prefix):
                ai_match_key = ai_full_key
                break
        
        if ai_match_key:
            img_id = extract_id(real_filename)
            pair = {
                "id": img_id,
                "real": generate_s3_url(BUCKET_NAME, REGION, real_key),
                "ai": generate_s3_url(BUCKET_NAME, REGION, ai_match_key)
            }
            pairs.append(pair)
    
    # Sort THIS batch by ID (1, 2, 3...)
    pairs.sort(key=lambda x: x['id'])
    return pairs

def generate_manifest():
    if not BUCKET_NAME or not REGION:
        print("Error: AWS credentials not found in .env")
        return

    # This will be a list of lists: [ [batch1], [batch2], ... ]
    master_manifest = []

    # 1. Find and Sort Batches from S3
    all_folders = list_s3_folders(BUCKET_NAME)
    
    # Filter for folders starting with 'real_images_1k'
    real_folders_list = sorted([f for f in all_folders if f.startswith('real_images_1k')])
    
    print(f"Found {len(real_folders_list)} real folders on S3. Processing in order: {real_folders_list}")

    for real_folder in real_folders_list:
        # Derive AI folder name
        ai_folder = real_folder.replace("real", "ai", 1)
        
        # Check if AI folder exists in our list of all folders
        if ai_folder in all_folders:
            batch_data = process_batch(real_folder, ai_folder)
            
            # Only append if the batch actually has data
            if batch_data:
                master_manifest.append(batch_data)
        else:
            print(f"Warning: Skipped '{real_folder}' - Missing AI counterpart '{ai_folder}' on S3")

    # 2. Write to JSON
    with open(OUTPUT_FILE, 'w') as f:
        json.dump(master_manifest, f, indent=2)

    print(f"\n--- Success! Generated {OUTPUT_FILE} with {len(master_manifest)} batches. ---")

if __name__ == "__main__":
    generate_manifest()