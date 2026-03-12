from huggingface_hub import snapshot_download
import os
import sys

def main():
    token = os.getenv('HF_TOKEN')
    model_name = os.getenv('MODEL_NAME', 'zpqrs/analyxt-analyst-AWQ')
    local_dir = '/app/model_cache'
    
    print(f"Downloading {model_name}...")
    
    if not token:
        print("ERROR: HF_TOKEN not found in environment")
        sys.exit(1)
    
    try:
        result = snapshot_download(
            model_name,
            token=token,
            local_dir=local_dir,
            ignore_patterns=['*.bin', '*.gguf', '*.pth', '*.pt']
        )
        
        files = os.listdir(local_dir) if os.path.exists(local_dir) else []
        print(f"Download complete: {len(files)} files at {result}")
        return 0
        
    except Exception as e:
        print(f"Download failed: {e}")
        import traceback
        traceback.print_exc()
        return 1

if __name__ == "__main__":
    sys.exit(main())