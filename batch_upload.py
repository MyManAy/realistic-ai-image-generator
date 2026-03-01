import os
import glob
import boto3
import mimetypes
from botocore.exceptions import NoCredentialsError, ClientError
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

ACCESS_KEY = os.getenv('AWS_ACCESS_KEY_ID')
SECRET_KEY = os.getenv('AWS_SECRET_ACCESS_KEY')
BUCKET_NAME = os.getenv('AWS_BUCKET_NAME')
REGION = os.getenv('AWS_REGION')

def get_existing_keys(s3_client, bucket, prefix):
    """
    Returns a set of all file keys currently in the S3 bucket under the given prefix.
    Uses pagination to handle buckets with thousands of files.
    """
    existing_keys = set()
    paginator = s3_client.get_paginator('list_objects_v2')
    
    # We append a slash to the prefix to ensure we only get contents OF that folder
    # matching_prefix = prefix if prefix.endswith('/') else prefix + '/'

    print(f"Checking existing files in s3://{bucket}/{prefix}...")
    
    try:
        for page in paginator.paginate(Bucket=bucket, Prefix=prefix):
            if 'Contents' in page:
                for obj in page['Contents']:
                    existing_keys.add(obj['Key'])
    except ClientError as e:
        print(f"Error checking existing files: {e}")
        
    return existing_keys

def upload_directory(local_path, s3_folder_prefix):
    """
    Uploads a directory to S3, skipping files that already exist.
    """
    
    # Initialize S3 Client
    s3_client = boto3.client(
        's3',
        aws_access_key_id=ACCESS_KEY,
        aws_secret_access_key=SECRET_KEY,
        region_name=REGION
    )

    if not os.path.isdir(local_path):
        print(f"Error: Folder '{local_path}' not found.")
        return

    # 1. Get list of files already in S3 to avoid re-uploading
    existing_keys = get_existing_keys(s3_client, BUCKET_NAME, s3_folder_prefix)

    print(f"--- Starting upload for: {local_path} -> s3://{BUCKET_NAME}/{s3_folder_prefix} ---")

    files_uploaded = 0
    files_skipped = 0

    for root, dirs, files in os.walk(local_path):
        for file in files:
            local_file_path = os.path.join(root, file)
            
            # Calculate the relative path
            relative_path = os.path.relpath(local_file_path, local_path)
            s3_key = os.path.join(s3_folder_prefix, relative_path).replace("\\", "/")

            # 2. CHECK: If file exists in our set, skip it
            if s3_key in existing_keys:
                # Optional: Print every skipped file (can be spammy if you have thousands)
                # print(f"Skipping: {file} (Already exists)")
                files_skipped += 1
                continue

            # Guess the MIME type
            content_type, _ = mimetypes.guess_type(local_file_path)
            if content_type is None:
                content_type = 'application/octet-stream'

            try:
                s3_client.upload_file(
                    local_file_path, 
                    BUCKET_NAME, 
                    s3_key,
                    ExtraArgs={
                        'ContentType': content_type,
                        'CacheControl': 'max-age=31536000' 
                    }
                )
                print(f"Uploaded: {file}")
                files_uploaded += 1
                
            except FileNotFoundError:
                print(f"File not found: {local_file_path}")
            except NoCredentialsError:
                print("Credentials not available")
                return
            except ClientError as e:
                print(f"Failed to upload {file}: {e}")

    print(f"--- Finished '{local_path}': {files_uploaded} uploaded, {files_skipped} skipped ---\n")

if __name__ == "__main__":
    folders_to_upload = []
    patterns = [
        "real_images_1k*",
        "ai_images_1k*",
    ]
    
    for pattern in patterns:
        matching_folders = glob.glob(pattern)
        for folder in matching_folders:
            if os.path.isdir(folder):
                folders_to_upload.append({
                    "local": folder,
                    "s3_prefix": folder
                })
    
    folders_to_upload.sort(key=lambda x: x["local"])
    
    if not folders_to_upload:
        print("No matching folders found!")
        print(f"Searched for patterns: {patterns}")
    else:
        print(f"Found {len(folders_to_upload)} folders to process:")
        for item in folders_to_upload:
            print(f"  - {item['local']}")
        print()
        
        for item in folders_to_upload:
            upload_directory(item["local"], item["s3_prefix"])