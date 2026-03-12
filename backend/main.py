import sys
import time
import json
import httpx
import asyncio
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from config.settings import *
from utils.retrieval import retrieve_chunks, setup_qdrant_indexes

app = FastAPI(title="Analyxt RAG API", version="1.0.0")
RUNPOD_URL = f"https://api.runpod.ai/v2/{RUNPOD_ENDPOINT_ID}/runsync"

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(run_setup())

async def run_setup():
    try:
        setup_qdrant_indexes()
    except Exception as e:
        print(f"Startup setup failed (non-fatal): {e}")

class ChatRequest(BaseModel):
    message: str
    ticker: str
    year: int

@app.get("/")
async def root():
    return {
        "service": "Analyxt RAG API",
        "version": "1.0.0",
        "status": "operational" if not MAINTENANCE_MODE else "maintenance"
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy" if not MAINTENANCE_MODE else "maintenance",
        "maintenance": MAINTENANCE_MODE,
        "timestamp": time.time()
    }


@app.post("/api/chat")
async def chat(request: ChatRequest):
    if MAINTENANCE_MODE:
        raise HTTPException(status_code=503, detail=MAINTENANCE_MESSAGE)
    
    start_time = time.time()
    
    try:
        chunks = retrieve_chunks(
            ticker=request.ticker,
            year=request.year,
            query=request.message,
            top_k=TOP_K_CHUNKS
        )
        
        if not chunks:
            return {
                "response": json.dumps({
                    "analysis": "I'm sorry, but I can't answer that question, perhaps try again with another question?",
                    "summary_tldr": "Can't answer this question",
                    "sentiment": "Neutral",
                    "risk_level": "Low",
                    "price_direction": "Neutral",
                    "confidence_score": 0.0,
                    "key_catalysts": []
                }),
                "evidence": [],
                "meta": {
                    "model": "analyxt-awq",
                    "chunks_retrieved": 0,
                    "duration_sec": round(time.time() - start_time, 2),
                    "tokens_sec": 0
                }
            }
        
        async with httpx.AsyncClient(timeout=RUNPOD_TIMEOUT) as client:
            response = await client.post(
                RUNPOD_URL,
                headers={
                    "Authorization": f"Bearer {RUNPOD_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "input": {
                        "ticker": request.ticker,
                        "year": request.year,
                        "query": request.message,
                        "context": chunks
                    }
                }
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"RunPod error: {response.text}"
                )
            
            result = response.json()
            output = result.get("output", {})
            bot_response = output.get("response", "{}")
            
            try:
                parsed_response = json.loads(bot_response)
                confidence = float(parsed_response.get("confidence_score", 0.0))
            except Exception:
                confidence = 0.0

            if confidence == 0.0:
                evidence = []
            else:
                actual_used_chunks = output.get("used_chunks", [])
                
                if actual_used_chunks:
                    evidence = [
                        {
                            "section": chunk.get("section", "Unknown"),
                            "text": chunk.get("display_text", chunk.get("text", "")),
                            "score": round(chunk.get("cross_encoder_score", 0.0), 3)
                        }
                        for chunk in actual_used_chunks[:3]
                    ]
                else:
                    top_scored_chunks = sorted(
                        chunks, 
                        key=lambda x: x.get("retrieval_score", 0.0), 
                        reverse=True
                    )
                    evidence = [
                        {
                            "section": chunk.get("section", "Unknown"),
                            "text": chunk.get("text", ""),
                            "score": round(chunk.get("retrieval_score", 0.0), 2)
                        }
                        for chunk in top_scored_chunks[:3]
                    ]
            
            total_duration = time.time() - start_time
            execution_time = result.get("executionTime", 0) / 1000
            estimated_tokens = len(bot_response) // 4
            tokens_per_sec = estimated_tokens / execution_time if execution_time > 0 else 0
            
            return {
                "response": bot_response,
                "evidence": evidence,
                "meta": {
                    "model": output.get("model", "analyxt-awq"),
                    "chunks_retrieved": len(chunks),
                    "duration_sec": round(total_duration, 2),
                    "tokens_sec": round(tokens_per_sec, 1)
                }
            }
    
    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504, 
            detail="Request timeout - please try again."
        )
    except Exception as e:
        print(f"Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)