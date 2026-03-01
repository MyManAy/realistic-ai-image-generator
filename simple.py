import os
import io
import boto3
from dotenv import load_dotenv
from PIL import Image

# Load environment variables
load_dotenv()

BUCKET_NAME = os.getenv('AWS_BUCKET_NAME')
REGION = os.getenv('AWS_REGION')

# --- CONFIGURATION ---
# False = Actually convert, upload new, and delete old.
# True  = Just print what would happen.
DRY_RUN = False
JPEG_QUALITY = 75  # 1-100, 85 is a good balance for web
# ---------------------

s3_client = boto3.client(
    's3',
    region_name=REGION,
    aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
    aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY')
)

def list_s3_folders(bucket):
    """Lists top-level folders (prefixes)."""
    folders = []
    paginator = s3_client.get_paginator('list_objects_v2')
    for page in paginator.paginate(Bucket=bucket, Delimiter='/'):
        if 'CommonPrefixes' in page:
            for prefix_obj in page['CommonPrefixes']:
                folders.append(prefix_obj['Prefix'].rstrip('/'))
    return folders

def list_s3_files(bucket, prefix):
    """Lists all files in a specific prefix."""
    files = []
    paginator = s3_client.get_paginator('list_objects_v2')
    search_prefix = prefix if prefix.endswith('/') else prefix + '/'
    
    for page in paginator.paginate(Bucket=bucket, Prefix=search_prefix):
        if 'Contents' in page:
            for obj in page['Contents']:
                key = obj['Key']
                if key == search_prefix: continue
                files.append(key)
    return files

def convert_and_swap(bucket, key):
    """Downloads PNG, converts to JPG, Uploads JPG, Deletes PNG."""
    try:
        # 1. Download image to memory
        file_obj = s3_client.get_object(Bucket=bucket, Key=key)
        file_content = file_obj['Body'].read()
        
        # 2. Open and Convert
        with Image.open(io.BytesIO(file_content)) as img:
            # PNGs can be RGBA (transparency). JPG must be RGB.
            if img.mode in ('RGBA', 'LA') or (img.mode == 'P' and 'transparency' in img.info):
                img = img.convert('RGB')
            
            # 3. Save as JPG to memory buffer
            output_buffer = io.BytesIO()
            img.save(output_buffer, format='JPEG', quality=JPEG_QUALITY)
            output_buffer.seek(0)
            
            # Define new filename
            new_key = key.rsplit('.', 1)[0] + '.jpg'
            
            # 4. Upload new JPG
            s3_client.put_object(
                Bucket=bucket, 
                Key=new_key, 
                Body=output_buffer, 
                ContentType='image/jpeg'
            )
            
            # 5. Delete old PNG
            s3_client.delete_object(Bucket=bucket, Key=key)
            
            print(f"   [SUCCESS] Converted: {os.path.basename(key)} -> {os.path.basename(new_key)}")

    except Exception as e:
        print(f"   [ERROR] Failed processing {key}: {e}")

def process_images():
    if not BUCKET_NAME:
        print("Error: AWS_BUCKET_NAME not found in .env")
        return

    mode = "DRY RUN" if DRY_RUN else "LIVE MODE"
    print(f"Starting PNG -> JPG Conversion in {mode}...\n")

    all_folders = list_s3_folders(BUCKET_NAME)
    
    # Filter for AI folders only
    ai_folders = sorted([f for f in all_folders if f.startswith('ai_images_1k')])

    converted_count = 0

    for folder in ai_folders:
        print(f"Scanning folder: {folder}...")
        files = list_s3_files(BUCKET_NAME, folder)
        
        for key in files:
            # Only process .png files
            if key.lower().endswith('.png'):
                if DRY_RUN:
                    new_key = key.rsplit('.', 1)[0] + '.jpg'
                    print(f"   [DRY RUN] Would convert {key} -> {new_key}")
                else:
                    convert_and_swap(BUCKET_NAME, key)
                
                converted_count += 1

    print(f"\nTotal images processed: {converted_count}")

if __name__ == "__main__":
    process_images()