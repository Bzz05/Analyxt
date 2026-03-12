# Analyxt

**SEC 10-K filings, analyzed by AI.** Ask a question about a public company's financials, risks, or operations — get a structured analysis grounded in the actual filing text, with evidence citations and confidence scoring.

**[Live Demo →](https://analyxt.vercel.app)**

![Chat interface — structured analysis with evidence citations](docs/screenshots/chat.png)

---

## Features

- **Five-stage RAG pipeline** — ingestion, vector indexing, retrieval with metadata filtering, cross-encoder reranking, and structured LLM generation
- **Small-to-big context expansion** — retrieved chunks are stitched with neighbors before reranking, widening the context window without flooding the model
- **Structured JSON output** — every response includes analysis, sentiment, risk level, price direction, confidence score, and key catalysts — validated by Pydantic
- **Evidence grounding** — the frontend displays the exact filing excerpts the model used, with relevance scores per chunk
- **Hallucination prevention** — model is constrained to retrieved passages only; evidence is suppressed when confidence is 0.0

---

## Pipeline

```
 User Query
     │
     ▼
 ┌────────┐   ┌────────┐   ┌────────┐   ┌────────┐   ┌────────┐
 │  SEC   │──▶│ Vector │──▶│  ANN   │──▶│ Cross- │──▶│  Qwen  │──▶ Structured
 │ Parser │   │ Index  │   │ Search │   │Encoder │   │  vLLM  │   JSON Response
 └────────┘   └────────┘   └────────┘   └────────┘   └────────┘
  Item 1       Qdrant       Top 15 +     Joint         AWQ 4-bit
  Item 1A      384-dim      small-to-    scoring       RunPod
  Item 7       embeddings   big expand   Top 5         Serverless
```

### 1. Ingestion

10-K filings are fetched via `sec-edgar-downloader`. BeautifulSoup strips boilerplate HTML. Custom regex extracts Item 1 (Business), Item 1A (Risk Factors), and Item 7 (MD&A) — with logic to skip Table of Contents matches.

### 2. Indexing

Extracted sections are semantically chunked and embedded via `all-MiniLM-L6-v2` (384 dimensions). Each vector is stored in Qdrant with metadata: ticker, fiscal year, section name, and neighbor chunk IDs for context expansion.

### 3. Retrieval

The query is embedded and matched against Qdrant with a hard metadata filter (ticker + year) applied before cosine similarity ranking. Top 15 candidates are fetched, then stitched with their previous/next neighbors (small-to-big expansion).

### 4. Reranking

A cross-encoder (`ms-marco-MiniLM-L-6-v2`) reads query and passage jointly — producing more precise relevance scores than the bi-encoder used in retrieval. Scores are min-max normalized; top 5 chunks are selected.

If the best raw score falls below a threshold, the query is classified as off-topic and a refusal is returned immediately, skipping the LLM entirely.

### 5. Generation

Top reranked chunks are injected into a structured RAG prompt. A fine-tuned Qwen model (AWQ 4-bit) runs on RunPod Serverless via vLLM. Output is validated JSON: analysis, summary, sentiment, risk level, price direction, confidence score, and key catalysts.

![Architecture view — each stage expands on hover to show implementation details](docs/screenshots/architecture.png)

---

## Stack

| Layer | Technology | Deployment |
|---|---|---|
| Frontend | Next.js, TailwindCSS | Vercel |
| Backend | FastAPI, httpx, Qdrant client | Koyeb |
| Vector DB | Qdrant | Qdrant Cloud |
| Embedding | all-MiniLM-L6-v2 | HuggingFace Inference API |
| Reranking | ms-marco-MiniLM-L-6-v2 | RunPod (in-handler) |
| Generation | Qwen AWQ 4-bit, vLLM | RunPod Serverless GPU |
| Data Pipeline | sec-edgar-downloader, BeautifulSoup | Local |

---

## Project Structure

```
analyxt/
├── frontend/                 # Next.js app
│   ├── app/                  # Pages and routing
│   ├── components/           # ChatView, AnalysisCard, Sidebar, etc.
│   └── data/                 # Static company metadata
├── backend/                  # FastAPI orchestration server
│   ├── main.py               # API routes (/api/chat, /health)
│   ├── config/settings.py    # Environment config + validation
│   └── utils/retrieval.py    # Qdrant retrieval + small-to-big expansion
├── runpod-handler/           # Serverless GPU inference handler
│   ├── handler.py            # Entry point: reranking + generation
│   ├── config/prompts.py     # RAG prompt template
│   ├── config/settings.py    # Model parameters
│   ├── download_model.py     # Model download for Docker build
│   └── Dockerfile            # Multi-stage build, bakes model into image
```

---

## Setup

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Backend

```bash
cd backend
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --reload
```

### RunPod Handler

```bash
cd runpod-handler

docker buildx build --platform linux/amd64 \
  --build-arg HF_TOKEN=<your-token> \
  -t <registry>/analyxt:latest \
  --load .

docker push <registry>/analyxt:latest
```

The model is baked into the Docker image at build time via a multi-stage build. Code-only changes rebuild the final layer in seconds — the model download layer stays cached.

---

## Environment Variables

### Backend

| Variable | Description |
|---|---|
| `QDRANT_URL` | Qdrant Cloud endpoint |
| `QDRANT_API_KEY` | Qdrant API key |
| `RUNPOD_ENDPOINT_ID` | RunPod serverless endpoint ID |
| `RUNPOD_API_KEY` | RunPod API key |
| `COLLECTION_NAME` | Qdrant collection name |
| `EMBEDDING_MODEL` | Embedding model for query encoding |
| `TOP_K_CHUNKS` | Number of chunks to retrieve |
| `RUNPOD_TIMEOUT` | Max wait time for RunPod (seconds) |
| `FRONTEND_URL` | Frontend origin for CORS |

### Frontend

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API URL |

---

## Design Decisions

**Baked model image.** The LLM is downloaded at `docker build` time and stored in the image. Cold starts are purely GPU VRAM loading (~30s) instead of model download (~5 min).

**Two-stage retrieval.** Bi-encoder search is fast but imprecise. Cross-encoder reranking reads query and passage jointly for much higher precision, but is too slow for the full corpus. The two-stage approach gets the best of both.

**Small-to-big expansion.** Each retrieved chunk is stitched with its neighbors using pre-stored IDs, giving the reranker and LLM wider context without increasing the initial retrieval count.

**Structured JSON output.** The model outputs a fixed schema validated by Pydantic, with regex fallback for malformed output. Frontend rendering is consistent regardless of model behavior.

---

## License

MIT
