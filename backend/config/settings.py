import os
from dotenv import load_dotenv

load_dotenv()

QDRANT_URL = os.getenv("QDRANT_URL")
QDRANT_API_KEY = os.getenv("QDRANT_API_KEY")
RUNPOD_ENDPOINT_ID = os.getenv("RUNPOD_ENDPOINT_ID")
RUNPOD_API_KEY = os.getenv("RUNPOD_API_KEY")

COLLECTION_NAME = os.getenv("COLLECTION_NAME")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL")

HF_API_TOKEN = os.getenv("HF_API_TOKEN")

TOP_K_CHUNKS = int(os.getenv("TOP_K_CHUNKS"))
ENABLE_SMALL_TO_BIG = os.getenv("ENABLE_SMALL_TO_BIG", "true").lower() == "true"
RUNPOD_TIMEOUT = int(os.getenv("RUNPOD_TIMEOUT", "120"))
MAINTENANCE_MODE = os.getenv("MAINTENANCE_MODE", "false").lower() == "true"
MAINTENANCE_MESSAGE = os.getenv("MAINTENANCE_MESSAGE", "System is under maintenance")
FRONTEND_URL = os.getenv("FRONTEND_URL")

def validate_config():
    required = {
        "QDRANT_URL": QDRANT_URL,
        "QDRANT_API_KEY": QDRANT_API_KEY,
        "RUNPOD_ENDPOINT_ID": RUNPOD_ENDPOINT_ID,
        "RUNPOD_API_KEY": RUNPOD_API_KEY
    }
    
    missing = [k for k, v in required.items() if not v]
    if missing:
        raise ValueError(f"Missing required environment variables: {', '.join(missing)}")

validate_config()