import runpod
import math
import json
import os
import re
from vllm import LLM, SamplingParams
from sentence_transformers import CrossEncoder
from pydantic import BaseModel, Field, field_validator
from typing import List
from config.settings import *
from config.prompts import create_rag_prompt

llm = None
cross_encoder = None

class AnalysisResponse(BaseModel):
    analysis: str = Field(min_length=1)
    summary_tldr: str = Field(min_length=1, max_length=200)
    sentiment: str
    risk_level: str
    price_direction: str
    confidence_score: float = Field(ge=0.0, le=1.0)
    key_catalysts: List[str] = Field(default_factory=list)

    @field_validator('sentiment')
    @classmethod
    def validate_sentiment(cls, v):
        if not v or not isinstance(v, str):
            return 'Neutral'
        v = v.strip().capitalize()
        return v if v in ['Positive', 'Negative', 'Neutral'] else 'Neutral'

    @field_validator('risk_level')
    @classmethod
    def validate_risk(cls, v):
        if not v or not isinstance(v, str):
            return 'Low'
        v = v.strip().capitalize()
        return v if v in ['Low', 'Medium', 'High'] else 'Low'

    @field_validator('price_direction')
    @classmethod
    def validate_price(cls, v):
        if not v or not isinstance(v, str):
            return 'Neutral'
        v = v.strip().capitalize()
        return v if v in ['Bullish', 'Bearish', 'Neutral'] else 'Neutral'

    @field_validator('confidence_score', mode='before')
    @classmethod
    def validate_confidence(cls, v):
        if v is None:
            return 0.5
        try:
            v = float(v)
        except:
            return 0.5
        return max(0.0, min(1.0, v))

    @field_validator('key_catalysts', mode='before')
    @classmethod
    def validate_catalysts(cls, v):
        if not v:
            return []
        if isinstance(v, str):
            return [v]
        if isinstance(v, list):
            return [str(c).strip() for c in v if c and str(c).strip()][:5]
        return []

    @field_validator('analysis', mode='before')
    @classmethod
    def validate_analysis(cls, v):
        if not v or not isinstance(v, str):
            return "Analysis not available"
        return v.strip()

    @field_validator('summary_tldr', mode='before')
    @classmethod
    def validate_summary(cls, v):
        if not v or not isinstance(v, str):
            return "Summary not available"
        v = v.strip()
        return v[:197] + "..." if len(v) > 200 else v


def initialize_model():
    global llm
    if llm is not None:
        return

    model_ready = os.path.exists(MODEL_CACHE_DIR) and len(os.listdir(MODEL_CACHE_DIR)) > 0

    if not model_ready:
        from huggingface_hub import snapshot_download
        snapshot_download(
            repo_id=MODEL_NAME,
            local_dir=MODEL_CACHE_DIR,
            token=os.environ.get("HF_TOKEN")
        )

    llm = LLM(
        model=MODEL_CACHE_DIR,
        gpu_memory_utilization=GPU_MEMORY_UTILIZATION,
        max_model_len=MAX_MODEL_LEN,
        quantization=QUANTIZATION,
        dtype="auto",
        trust_remote_code=True,
        tokenizer_mode="auto",
    )


def initialize_cross_encoder():
    global cross_encoder
    if cross_encoder is not None:
        return
    cross_encoder = CrossEncoder('cross-encoder/ms-marco-MiniLM-L-6-v2')


def rerank_chunks(query: str, chunks: list, top_k: int = 5) -> tuple:
    initialize_cross_encoder()

    pairs = []
    for chunk in chunks:
        text = chunk.get('rerank_text', chunk.get('display_text', chunk.get('text', '')))
        text_truncated = ' '.join(text.split()[:512])
        pairs.append([query, text_truncated])

    raw_scores = cross_encoder.predict(pairs)
    best_raw_score = float(max(raw_scores)) if len(raw_scores) > 0 else -99.0

    if len(raw_scores) > 1:
        min_score = min(raw_scores)
        max_score = max(raw_scores)
        
        for chunk, score in zip(chunks, raw_scores):
            chunk['raw_cross_encoder_score'] = float(score)
            if max_score > min_score:
                normalized = 0.10 + 0.85 * ((float(score) - min_score) / (max_score - min_score))
            else:
                normalized = 0.50
            chunk['cross_encoder_score'] = normalized
    else:
        for chunk in chunks:
            chunk['raw_cross_encoder_score'] = float(raw_scores[0]) if len(raw_scores) > 0 else -99.0
            chunk['cross_encoder_score'] = 0.85

    chunks.sort(key=lambda x: x['cross_encoder_score'], reverse=True)
    selected = chunks[:top_k]

    return selected, best_raw_score

def extract_json_from_text(text: str) -> dict:
    if not text or len(text.strip()) == 0:
        return {}

    original = text
    text = text.replace("```json", "").replace("```", "").strip()
    text = text.replace('"""', '"')

    if "{" in text and "}" in text:
        start = text.find("{")
        end = text.rfind("}") + 1
        text = text[start:end]
    elif "{" in text:
        start = text.find("{")
        text = text[start:]
        if text.count('"') % 2 != 0:
            text += '"'
        text += '}'

    def clean_json_string(s: str) -> str:
        result = []
        in_string = False
        i = 0
        while i < len(s):
            c = s[i]
            if c == '"' and (i == 0 or s[i-1] != '\\'):
                in_string = not in_string
                result.append(c)
            elif in_string and c == '\\' and i + 1 < len(s):
                next_c = s[i+1]
                if next_c == 'n':
                    result.append(' ')
                    i += 2
                    continue
                elif next_c in ('"', '\\', '/', 'b', 'f', 'r', 't'):
                    result.append(c)
                    result.append(next_c)
                    i += 2
                    continue
                else:
                    result.append(next_c)
                    i += 2
                    continue
            elif in_string and c == '\n':
                result.append(' ')
            else:
                result.append(c)
            i += 1
        return ''.join(result)

    text = clean_json_string(text)

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    text = re.sub(r'"\s*\n\s*"', '",\n"', text)
    text = re.sub(r'"\s{2,}"', '", "', text)
    text = re.sub(r'\]\s*\n\s*"', '],\n"', text)
    text = re.sub(r'([0-9])\s*\n\s*"', r'\1,\n"', text)

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    fields = {}

    for pattern in [
        r'"analysis"\s*:\s*"((?:[^"\\]|\\.)*)"',
        r'"analysis"\s*:\s*"([^"]{20,})',
    ]:
        match = re.search(pattern, original, re.DOTALL)
        if match:
            val = match.group(1).replace('\\n', ' ').replace('\n', ' ').strip()
            if len(val) > 20:
                fields["analysis"] = val
                break

    for pattern in [
        r'"summary_tldr"\s*:\s*"((?:[^"\\]|\\.)*)"',
        r'"summary_tldr"\s*:\s*"([^"]{5,})',
    ]:
        match = re.search(pattern, original)
        if match:
            fields["summary_tldr"] = match.group(1).strip()
            break

    match = re.search(r'"sentiment"\s*:\s*"?(Positive|Negative|Neutral)"?', original, re.IGNORECASE)
    if match:
        fields["sentiment"] = match.group(1).capitalize()

    match = re.search(r'"risk_level"\s*:\s*"?(Low|Medium|High)"?', original, re.IGNORECASE)
    if match:
        fields["risk_level"] = match.group(1).capitalize()

    match = re.search(r'"price_direction"\s*:\s*"?(Bullish|Bearish|Neutral)"?', original, re.IGNORECASE)
    if match:
        fields["price_direction"] = match.group(1).capitalize()

    match = re.search(r'"confidence_score"\s*:\s*([0-9.]+)', original)
    if match:
        try:
            fields["confidence_score"] = float(match.group(1))
        except:
            pass

    match = re.search(r'"key_catalysts"\s*:\s*\[(.*?)\]', original, re.DOTALL)
    if match:
        catalysts = re.findall(r'"([^"]+)"', match.group(1))
        if catalysts:
            fields["key_catalysts"] = catalysts

    return fields


OFF_TOPIC_THRESHOLD = -8.0

def generate_analysis(ticker: str, year: int, query: str, context_chunks: list) -> tuple:
    reranked_chunks, best_raw_score = rerank_chunks(query, context_chunks, top_k=5)

    if best_raw_score < OFF_TOPIC_THRESHOLD:
        refusal = AnalysisResponse(
            analysis="This specific metric is not explicitly detailed in the analyzed SEC filings. I cannot verify this information based on the current disclosure.",
            summary_tldr="Not found in filings",
            sentiment="Neutral",
            risk_level="Low",
            price_direction="Neutral",
            confidence_score=0.0,
            key_catalysts=[]
        )
        return refusal.model_dump_json(), reranked_chunks

    prompt = create_rag_prompt(ticker, year, query, reranked_chunks)

    sampling_params = SamplingParams(
        temperature=TEMPERATURE,
        top_p=TOP_P,
        max_tokens=MAX_TOKENS,
        repetition_penalty=REPETITION_PENALTY,
        stop=["<|end_of_text|>"],
        skip_special_tokens=True
    )

    outputs = llm.generate([prompt], sampling_params)
    raw_output = outputs[0].outputs[0].text.strip()

    if len(raw_output) == 0:
        result = AnalysisResponse(
            analysis="Model generated no output. Please try again.",
            summary_tldr="Generation failed, please retry.",
            sentiment="Neutral",
            risk_level="Low",
            price_direction="Neutral",
            confidence_score=0.0,
            key_catalysts=[]
        )
        return result.model_dump_json()

    extracted = extract_json_from_text(raw_output)

    if not extracted or len(extracted) < 3:
        extracted = {
            "analysis": raw_output[:800] if len(raw_output) > 20 else "Unable to generate analysis",
            "summary_tldr": "Generation incomplete"
        }

    try:
        validated = AnalysisResponse(**extracted)
        return validated.model_dump_json(), reranked_chunks
    except Exception:
        fallback = AnalysisResponse(
            analysis=extracted.get("analysis", "Validation error"),
            summary_tldr=extracted.get("summary_tldr", "Error"),
            sentiment=extracted.get("sentiment", "Neutral"),
            risk_level=extracted.get("risk_level", "Low"),
            price_direction=extracted.get("price_direction", "Neutral"),
            confidence_score=float(extracted.get("confidence_score", 0.5)),
            key_catalysts=extracted.get("key_catalysts", [])
        )
        return fallback.model_dump_json(), reranked_chunks


def handler(event):
    try:
        initialize_model()

        input_data = event["input"]

        ticker = input_data.get("ticker", "UNKNOWN")
        year = input_data.get("year", 2023)
        query = input_data.get("query", "")
        context = input_data.get("context", [])

        if not context:
            fallback = AnalysisResponse(
                analysis="No context chunks provided.",
                summary_tldr="No data available.",
                sentiment="Neutral",
                risk_level="Low",
                price_direction="Neutral",
                confidence_score=0.0,
                key_catalysts=[]
            )
            return {
                "error": "No context",
                "response": fallback.model_dump_json()
            }
        
        response_json, used_chunks = generate_analysis(ticker, year, query, context)

        return {
            "response": response_json,
            "used_chunks": used_chunks,
            "chunks_used": len(context),
            "ticker": ticker,
            "year": year,
            "model": MODEL_NAME
        }

    except Exception as e:
        import traceback
        traceback.print_exc()

        fallback = AnalysisResponse(
            analysis="An error occurred while processing your request. Please try again.",
            summary_tldr="Processing error.",
            sentiment="Neutral",
            risk_level="Low",
            price_direction="Neutral",
            confidence_score=0.0,
            key_catalysts=[]
        )
        return {
            "error": str(e),
            "response": fallback.model_dump_json()
        }


runpod.serverless.start({"handler": handler})