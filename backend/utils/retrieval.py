from qdrant_client import QdrantClient
from qdrant_client.models import Filter, FieldCondition, MatchValue
from huggingface_hub import InferenceClient
from config.settings import *

_qdrant_client = None
_hf_client = None

def get_qdrant_client():
    global _qdrant_client
    if _qdrant_client is None:
        _qdrant_client = QdrantClient(url=QDRANT_URL, api_key=QDRANT_API_KEY)
    return _qdrant_client

def get_hf_client():
    global _hf_client
    if _hf_client is None:
        _hf_client = InferenceClient(token=HF_API_TOKEN)
    return _hf_client

def setup_qdrant_indexes():
    client = get_qdrant_client()
    try:
        client.create_payload_index(
            collection_name=COLLECTION_NAME,
            field_name="ticker",
            field_schema="keyword"
        )
    except Exception:
        pass
    try:
        client.create_payload_index(
            collection_name=COLLECTION_NAME,
            field_name="year",
            field_schema="integer"
        )
    except Exception:
        pass

def embed_query(text: str) -> list:
    client = get_hf_client()
    embedding = client.feature_extraction(
        text=text,
        model=f"sentence-transformers/{EMBEDDING_MODEL}"
    )
    return embedding

def retrieve_chunks(ticker: str, year: int, query: str, top_k: int = None):
    if top_k is None:
        top_k = TOP_K_CHUNKS
    
    client = get_qdrant_client()
    query_vector = embed_query(query)
    retrieve_count = 15
    
    try:
        response = client.query_points(
            collection_name=COLLECTION_NAME,
            query=query_vector,
            limit=retrieve_count,
            query_filter=Filter(
                must=[
                    FieldCondition(key="ticker", match=MatchValue(value=ticker)),
                    FieldCondition(key="year", match=MatchValue(value=year))
                ]
            ),
            with_payload=True,
            with_vectors=False
        )
    except Exception:
        return []
    
    search_results = response.points if hasattr(response, 'points') else []
    
    if not search_results:
        return []
    
    chunks = []
    for point in search_results:
        chunk = point.payload.copy()
        chunk['retrieval_score'] = point.score
        chunk['point_id'] = str(point.id)
        chunks.append(chunk)
    
    if ENABLE_SMALL_TO_BIG:
        expanded = []
        seen_ids = set()
        
        for chunk in chunks[:top_k]:
            point_id = chunk['point_id']
            prev_text = ""
            next_text = ""
            
            prev_id = chunk.get("prev_chunk_id")
            if prev_id:
                try:
                    prev_points = client.retrieve(
                        collection_name=COLLECTION_NAME,
                        ids=[prev_id]
                    )
                    if prev_points:
                        prev_text = prev_points[0].payload.get('display_text', '')
                        if str(prev_id) not in seen_ids:
                            prev_chunk = prev_points[0].payload.copy()
                            prev_chunk['retrieval_score'] = chunk['retrieval_score'] * 0.9
                            prev_chunk['point_id'] = str(prev_id)
                            expanded.append(prev_chunk)
                            seen_ids.add(str(prev_id))
                except:
                    pass
            
            next_id = chunk.get("next_chunk_id")
            if next_id:
                try:
                    next_points = client.retrieve(
                        collection_name=COLLECTION_NAME,
                        ids=[next_id]
                    )
                    if next_points:
                        next_text = next_points[0].payload.get('display_text', '')
                        if str(next_id) not in seen_ids:
                            next_chunk = next_points[0].payload.copy()
                            next_chunk['retrieval_score'] = chunk['retrieval_score'] * 0.9
                            next_chunk['point_id'] = str(next_id)
                            expanded.append(next_chunk)
                            seen_ids.add(str(next_id))
                except:
                    pass
            
            if point_id not in seen_ids:
                stitched_chunk = chunk.copy()
                current_text = chunk.get('display_text', '')
                
                stitched_parts = []
                if prev_text:
                    stitched_parts.append(prev_text)
                stitched_parts.append(current_text)
                if next_text:
                    stitched_parts.append(next_text)
                
                stitched_chunk['rerank_text'] = ' '.join(stitched_parts)
                stitched_chunk['display_text'] = current_text
                stitched_chunk['stitched'] = True
                
                expanded.append(stitched_chunk)
                seen_ids.add(point_id)
        
        return expanded
    
    return chunks