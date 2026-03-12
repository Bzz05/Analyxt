import os

MODEL_NAME = os.getenv("MODEL_NAME")
MODEL_REVISION = os.getenv("MODEL_REVISION", "main")
QUANTIZATION = os.getenv("QUANTIZATION", "awq")

GPU_MEMORY_UTILIZATION = float(os.getenv("GPU_MEMORY_UTILIZATION", "0.90"))
MAX_MODEL_LEN = int(os.getenv("MAX_MODEL_LEN", "2048"))

TEMPERATURE = float(os.getenv("TEMPERATURE", "0.4"))
TOP_P = float(os.getenv("TOP_P", "0.9"))
MAX_TOKENS = int(os.getenv("MAX_TOKENS", "600"))
REPETITION_PENALTY = float(os.getenv("REPETITION_PENALTY", "1.15"))

MODEL_CACHE_DIR = os.getenv("MODEL_CACHE_DIR", "/app/model_cache")