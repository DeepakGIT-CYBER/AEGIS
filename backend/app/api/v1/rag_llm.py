from fastapi import APIRouter
from pydantic import BaseModel
import os
import urllib.request
import json

router = APIRouter(prefix="/api/v1/ai", tags=["ai-rag-llm"])

DOCS_STORE: list[dict[str, str]] = [
    {
        "id": "doc-1",
        "title": "AEGIS Consent & Session State Machine",
        "text": "Participants grant pseudonymized consent before session assignment, start, pause, or completion.",
    },
    {
        "id": "doc-2",
        "title": "AI Companion Memory & Boundary Controls",
        "text": "Users can inspect memories, preview and apply corrections, challenge/redirect responses, and evaluate scope boundaries.",
    },
    {
        "id": "doc-3",
        "title": "Rubric Scoring & Reproducible Exports",
        "text": "Tasks score issue recognition, action choice, and consequence explanation, with manifest and SHA-256 checksum export.",
    },
]


class RagIndexRequest(BaseModel):
    title: str
    text: str


class RagQueryRequest(BaseModel):
    query: str
    model: str | None = None
    ollama_url: str | None = None


@router.get("/docs")
def list_docs():
    return {"count": len(DOCS_STORE), "documents": DOCS_STORE}


@router.post("/index")
def index_doc(req: RagIndexRequest):
    item = {
        "id": f"doc-{len(DOCS_STORE) + 1}",
        "title": req.title.strip() or "Research Note",
        "text": req.text.strip(),
    }
    DOCS_STORE.append(item)
    return {"indexed": item, "total_documents": len(DOCS_STORE)}


@router.post("/rag-chat")
def rag_chat(req: RagQueryRequest):
    q_terms = {w.lower().strip(".,!?") for w in req.query.split() if len(w) > 2}
    scored = []
    for d in DOCS_STORE:
        hay = f"{d['title']} {d['text']}".lower()
        overlap = sum(1 for t in q_terms if t in hay)
        scored.append((overlap, d))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    top_docs = [d for _, d in scored[:2]]
    context_block = "\n".join(f"- [{d['title']}] {d['text']}" for d in top_docs)

    ollama_url = (req.ollama_url or os.getenv("AEGIS_OLLAMA_URL") or "http://127.0.0.1:11434").rstrip("/")
    model = req.model or os.getenv("AEGIS_OLLAMA_MODEL") or "llama3.2:1b"

    prompt = (
        f"You are the AEGIS AI Research Assistant. Use the retrieved context when relevant.\n\n"
        f"Retrieved Context:\n{context_block}\n\n"
        f"Question: {req.query}\nAnswer concisely:"
    )

    try:
        payload = json.dumps({"model": model, "prompt": prompt, "stream": False}).encode("utf-8")
        request = urllib.request.Request(
            f"{ollama_url}/api/generate",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(request, timeout=15) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            return {
                "answer": body.get("response", ""),
                "model": model,
                "provider": "ollama",
                "retrieved_docs": top_docs,
            }
    except Exception as exc:
        return {
            "answer": f"Grounded RAG summary (Ollama offline/unreachable: {exc}):\n{context_block}",
            "model": model,
            "provider": "rag-fallback",
            "retrieved_docs": top_docs,
        }