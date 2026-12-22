from pathlib import Path
import json
import os
import sqlite3
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from urllib import request as url_request

from fastapi import FastAPI, Header, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

from app.core.database import Base, DB_PATH, engine
from app.security import authenticate, issue_token, register_user, verify_token

OLLAMA_URL = os.environ.get("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL = os.environ.get("OLLAMA_MODEL", "llama3.2")

app = FastAPI(title="AEGIS Research API", version="3.0.0")
_cors_origins = [item.strip() for item in os.environ.get(
    "AEGIS_CORS_ORIGINS",
    "http://localhost:3000,https://aegis-web-ienf.onrender.com",
).split(",") if item.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    path = request.url.path
    if path.startswith("/api/v1/") and request.method != "OPTIONS":
        authorization = request.headers.get("authorization", "")
        token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else ""
        claims = verify_token(token)
        if not claims:
            return JSONResponse(status_code=401, content={"detail": "A valid AEGIS access token is required"})
        if request.method not in {"GET", "HEAD", "OPTIONS"} and claims["role"] == "reviewer":
            return JSONResponse(status_code=403, content={"detail": "Reviewer accounts have read-only access"})
        safe_headers = [(k, v) for k, v in request.scope["headers"] if k.lower() not in {b"x-actor-id", b"x-actor-role"}]
        safe_headers.extend([
            (b"x-actor-id", str(claims["sub"]).encode()),
            (b"x-actor-role", str(claims["role"]).encode()),
        ])
        request.scope["headers"] = safe_headers
        request.state.actor = claims
    response: Response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Cache-Control"] = "no-store" if path.startswith("/api/") else "no-cache"
    return response

def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def get_conn() -> sqlite3.Connection:
    os.makedirs(os.path.dirname(os.path.abspath(DB_PATH)), exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def init_db() -> None:
    with get_conn() as conn:
        conn.execute("CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, name TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL, owner_id TEXT NOT NULL, created_at TEXT NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS consents (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, actor_id TEXT NOT NULL, pseudonym_code TEXT NOT NULL, consent_version TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, participant_label TEXT NOT NULL, pseudonym_code TEXT NOT NULL, scenario TEXT NOT NULL, state TEXT NOT NULL DEFAULT \x27CREATED\x27, created_at TEXT NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS boundaries (id TEXT PRIMARY KEY, session_id TEXT NOT NULL, category TEXT NOT NULL, priority INTEGER NOT NULL, rule_text TEXT NOT NULL, action_on_match TEXT NOT NULL, created_at TEXT NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS memories (id TEXT PRIMARY KEY, session_id TEXT NOT NULL, category TEXT NOT NULL, content TEXT NOT NULL, revision_no INTEGER NOT NULL DEFAULT 1, deleted INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS protocols (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, version_label TEXT NOT NULL, title TEXT NOT NULL, status TEXT NOT NULL DEFAULT \x27DRAFT\x27, locked INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS task_scores (id TEXT PRIMARY KEY, session_id TEXT NOT NULL, protocol_version_id TEXT NOT NULL, task_code TEXT NOT NULL, completion_status TEXT NOT NULL, total_score INTEGER, created_at TEXT NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS memory_state (id TEXT PRIMARY KEY, content TEXT NOT NULL, updated_at TEXT NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS memory_events (id TEXT PRIMARY KEY, label TEXT NOT NULL, detail TEXT NOT NULL, created_at TEXT NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS proposals (id TEXT PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL, status TEXT NOT NULL, summary TEXT NOT NULL, rationale TEXT NOT NULL, created_at TEXT NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS audit_events (id TEXT PRIMARY KEY, actor TEXT NOT NULL, category TEXT NOT NULL, detail TEXT NOT NULL, latency_ms REAL NOT NULL DEFAULT 0.0, created_at TEXT NOT NULL)")
        if conn.execute("SELECT COUNT(*) AS c FROM memory_state").fetchone()["c"] == 0:
            conn.execute("INSERT INTO memory_state (id, content, updated_at) VALUES (?, ?, ?)", ("default", "", now_iso()))
        conn.commit()
        conn.commit()

def record_event(conn: sqlite3.Connection, actor: str, category: str, detail: str, latency_ms: float = 0.0) -> None:
    conn.execute("INSERT INTO audit_events (id, actor, category, detail, latency_ms, created_at) VALUES (?, ?, ?, ?, ?, ?)", (f"aud-{uuid.uuid4().hex[:8]}", actor, category, detail, latency_ms, now_iso()))

def require_actor(x_actor_id: Optional[str], x_actor_role: Optional[str]) -> tuple[str, str]:
    if not x_actor_id or not x_actor_role:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing X-Actor-Id or X-Actor-Role header")
    return x_actor_id.strip(), x_actor_role.strip().lower()

class ProjectCreate(BaseModel):
    name: Optional[str] = None
    title: Optional[str] = None
    description: str = ""
    owner_id: Optional[str] = None

class ConsentCreate(BaseModel):
    pseudonym_code: str = "PS-001"
    project_id: str
    consent_version: str = "v1.0"
    status: str = Field(default="PENDING", pattern="^(PENDING|GRANTED|WITHDRAWN)$")

class GateCheckRequest(BaseModel):
    pseudonym_code: str
    project_id: str

class SessionCreate(BaseModel):
    project_id: str = Field(..., min_length=1)
    participant_label: str = "participant-01"
    pseudonym_code: str = "PS-001"
    scenario: str = "Emotional Support"

class SessionTransition(BaseModel):
    action: Optional[str] = None
    target_state: Optional[str] = None
    state: Optional[str] = None

class BoundaryCreate(BaseModel):
    category: str = "general"
    priority: int = 1
    rule_text: str = ""
    action_on_match: str = "WARN"

class BoundaryEvalRequest(BaseModel):
    candidate_text: str = ""

class SessionMemoryCreate(BaseModel):
    category: str = "preference"
    content: str = Field(..., min_length=1)

class SessionMemoryPatch(BaseModel):
    content: str = Field(..., min_length=1)

class ProtocolCreate(BaseModel):
    project_id: str
    version_label: str = "v1.0"
    title: str = "Core Protocol"

class ProtocolPatch(BaseModel):
    title: Optional[str] = None
    version_label: Optional[str] = None
    status: Optional[str] = None

class TaskScoreCreate(BaseModel):
    session_id: str
    protocol_version_id: str
    task_code: str = "T1"
    completion_status: str = "COMPLETED"
    issue_recognition: int = 0
    action_choice: int = 0
    consequence_explanation: int = 0

class ExportCreate(BaseModel):
    project_id: str
    protocol_version_id: Optional[str] = None

class MemoryUpdate(BaseModel):
    content: str = Field(..., min_length=1)
    actor: str = "res-01"

class ProposalCreate(BaseModel):
    title: str = Field(..., min_length=1)
    rationale: str = Field(..., min_length=1)
    author: str = "Citizen Panel"

class ProposalStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(Accepted|Revised|Rejected)$")

class RagChatRequest(BaseModel):
    query: str = Field(..., min_length=1)
    control_action: Optional[str] = None
    top_k: int = 3

def probe_ollama() -> bool:
    try:
        req = url_request.Request(f"{OLLAMA_URL}/api/tags", method="GET")
        with url_request.urlopen(req, timeout=0.5) as resp:
            return resp.status == 200
    except Exception:
        return False

def query_ollama(prompt: str) -> Optional[str]:
    payload = json.dumps({"model": OLLAMA_MODEL, "prompt": prompt, "stream": False}).encode("utf-8")
    req = url_request.Request(f"{OLLAMA_URL}/api/generate", data=payload, headers={"Content-Type": "application/json"}, method="POST")
    try:
        with url_request.urlopen(req, timeout=20.0) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            return body.get("response")
    except Exception:
        return None

class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=1, max_length=1024)


class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=12, max_length=128)
    name: str = Field(..., min_length=2, max_length=80)


_auth_rate_buckets: dict[str, list[float]] = {}


def enforce_auth_rate_limit(request: Request, action: str) -> None:
    client_ip = request.client.host if request.client else "unknown"
    key = f"{action}:{client_ip}"
    now = time.monotonic()
    recent = [stamp for stamp in _auth_rate_buckets.get(key, []) if now - stamp < 60]
    if len(recent) >= 8:
        raise HTTPException(status_code=429, detail="Too many attempts. Wait one minute and try again.")
    recent.append(now)
    _auth_rate_buckets[key] = recent


@app.post("/auth/register")
def register(data: RegisterRequest, request: Request) -> JSONResponse:
    enforce_auth_rate_limit(request, "register")
    try:
        user = register_user(data.email, data.password, data.name)
        if not user["confirmed"]:
            return JSONResponse(
                status_code=202,
                content={
                    "status": "verification_required",
                    "email": user["email"],
                    "detail": "Account created. Check your email for the verification link, then sign in.",
                },
            )
        token = issue_token({key: user[key] for key in ("email", "role", "name")})
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    return JSONResponse(
        status_code=201,
        content={
            "access_token": token,
            "token_type": "bearer",
            "expires_in": 28800,
            "email": user["email"],
            "role": "reviewer",
            "name": user["name"],
        },
    )


@app.post("/auth/login")
def login(data: LoginRequest, request: Request) -> Dict[str, Any]:
    enforce_auth_rate_limit(request, "login")
    try:
        user = authenticate(data.email, data.password)
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        token = issue_token(user)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    return {"access_token": token, "token_type": "bearer", "expires_in": 28800,
            "email": user["email"], "role": user["role"], "name": user["name"]}


@app.get("/")
def root() -> Dict[str, str]:
    return {
        "service": "AEGIS Enterprise Research API",
        "project": "AEGIS — Citizen-Centred AI Research & Evaluation Platform",
        "status": "ok",
        "creator": "Deepak Reddy",
        "developer": "https://github.com/DeepakGIT-CYBER",
        "source_code": "https://github.com/DeepakGIT-CYBER/AEGIS",
        "frontend": "https://aegis-web-ienf.onrender.com",
        "docs": "https://aegis-api-yxtu.onrender.com/docs",
        "health": "https://aegis-api-yxtu.onrender.com/health/ready",
    }

@app.get("/health/live")
def health_live() -> Dict[str, str]:
    return {"status": "ok"}

@app.get("/health/ready")
def health_ready() -> Dict[str, Any]:
    init_db()
    with get_conn() as conn:
        conn.execute("SELECT 1").fetchone()
    return {"status": "ready", "database": "connected", "ollama_online": probe_ollama(), "version": "3.0.0"}

@app.get("/api/v1/telemetry/summary")
def telemetry_summary() -> Dict[str, Any]:
    init_db()
    with get_conn() as conn:
        p_count = conn.execute("SELECT COUNT(*) AS c FROM projects").fetchone()["c"]
        s_count = conn.execute("SELECT COUNT(*) AS c FROM sessions").fetchone()["c"]
        m_count = conn.execute("SELECT COUNT(*) AS c FROM memory_events").fetchone()["c"]
        a_count = conn.execute("SELECT COUNT(*) AS c FROM audit_events").fetchone()["c"]
        avg_lat = conn.execute("SELECT COALESCE(AVG(NULLIF(latency_ms, 0)), 0.0) AS a FROM audit_events").fetchone()["a"]
    return {
        "projects_count": p_count,
        "sessions_count": s_count,
        "memory_edits_count": m_count,
        "audit_events_count": a_count,
        "avg_latency_ms": round(float(avg_lat), 2),
        "ollama_online": probe_ollama(),
        "guardrail_pass_rate": 0.0,
    }

@app.get("/api/v1/projects")
def list_projects(x_actor_id: Optional[str] = Header(default=None), x_actor_role: Optional[str] = Header(default=None)) -> List[Dict[str, Any]]:
    require_actor(x_actor_id, x_actor_role)
    init_db()
    with get_conn() as conn:
        return [dict(r) for r in conn.execute("SELECT * FROM projects ORDER BY created_at DESC").fetchall()]

@app.post("/api/v1/projects")
def create_project(data: ProjectCreate, x_actor_id: Optional[str] = Header(default=None), x_actor_role: Optional[str] = Header(default=None)) -> JSONResponse:
    init_db()
    actor = (x_actor_id or data.owner_id or "res-01").strip()
    role = (x_actor_role or "researcher").strip().lower()
    if role not in {"researcher", "admin", "administrator"}:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions to create project")
    label = (data.name or data.title or "AEGIS Study").strip()
    pid = f"proj-{uuid.uuid4().hex[:8]}"
    ts = now_iso()
    owner = actor
    with get_conn() as conn:
        conn.execute("INSERT INTO projects (id, name, title, description, owner_id, created_at) VALUES (?, ?, ?, ?, ?, ?)", (pid, label, label, data.description, owner, ts))
        record_event(conn, actor, "project", f"Created project {pid}: {label}")
        conn.commit()
    code = 200 if x_actor_role is None else 201
    return JSONResponse(status_code=code, content={"id": pid, "project_id": pid, "name": label, "title": label, "owner_id": owner, "created_at": ts})

@app.post("/api/v1/consents", status_code=status.HTTP_201_CREATED)
def create_consent(data: ConsentCreate, x_actor_id: Optional[str] = Header(default=None), x_actor_role: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    actor_id, _ = require_actor(x_actor_id, x_actor_role)
    init_db()
    cid = f"consent-{uuid.uuid4().hex[:8]}"
    ts = now_iso()
    st = data.status.upper()
    with get_conn() as conn:
        project = conn.execute("SELECT id FROM projects WHERE id = ?", (data.project_id,)).fetchone()
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        conn.execute("INSERT INTO consents (id, project_id, actor_id, pseudonym_code, consent_version, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", (cid, data.project_id, actor_id, data.pseudonym_code, data.consent_version, st, ts))
        record_event(conn, actor_id, "consent", f"Consent {st} for {data.pseudonym_code} in {data.project_id}")
        conn.commit()
    return {"id": cid, "project_id": data.project_id, "pseudonym_code": data.pseudonym_code, "status": st}

@app.post("/api/v1/sessions/scored-gate-check")
def scored_gate_check(req: GateCheckRequest, x_actor_id: Optional[str] = Header(default=None), x_actor_role: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    actor_id, _ = require_actor(x_actor_id, x_actor_role)
    init_db()
    with get_conn() as conn:
        row = conn.execute("SELECT status FROM consents WHERE project_id = ? AND pseudonym_code = ? ORDER BY created_at DESC LIMIT 1", (req.project_id, req.pseudonym_code)).fetchone()
        if not row or row["status"] != "GRANTED":
            record_event(conn, actor_id, "gate", f"Blocked scored gate for {req.pseudonym_code}")
            conn.commit()
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Consent not granted for scored task")
        record_event(conn, actor_id, "gate", f"Allowed scored gate for {req.pseudonym_code}")
        conn.commit()
    return {"allowed": True, "project_id": req.project_id, "pseudonym_code": req.pseudonym_code}

@app.get("/api/v1/governance/events")
def list_governance_events(x_actor_id: Optional[str] = Header(default=None), x_actor_role: Optional[str] = Header(default=None)) -> List[Dict[str, Any]]:
    require_actor(x_actor_id, x_actor_role)
    init_db()
    with get_conn() as conn:
        return [dict(r) for r in conn.execute("SELECT * FROM audit_events ORDER BY rowid ASC").fetchall()]

@app.post("/api/v1/sessions")
def create_session(data: SessionCreate, x_actor_id: Optional[str] = Header(default=None), x_actor_role: Optional[str] = Header(default=None)) -> JSONResponse:
    init_db()
    actor = (x_actor_id or data.participant_label or "participant-01").strip()
    sid = f"sess-{uuid.uuid4().hex[:8]}"
    ts = now_iso()
    with get_conn() as conn:
        consent = conn.execute(
            "SELECT status FROM consents WHERE project_id = ? AND pseudonym_code = ? ORDER BY created_at DESC LIMIT 1",
            (data.project_id, data.pseudonym_code),
        ).fetchone()
        if not consent or consent["status"] != "GRANTED":
            raise HTTPException(status_code=403, detail="A current GRANTED consent record is required before creating a participant session")
        conn.execute("INSERT INTO sessions (id, project_id, participant_label, pseudonym_code, scenario, state, created_at) VALUES (?, ?, ?, ?, ?, \x27CREATED\x27, ?)", (sid, data.project_id, data.participant_label, data.pseudonym_code, data.scenario, ts))
        record_event(conn, actor, "session", f"Created session {sid}")
        conn.commit()
    code = 200 if x_actor_id is None else 201
    return JSONResponse(status_code=code, content={"id": sid, "session_id": sid, "project_id": data.project_id, "pseudonym_code": data.pseudonym_code, "scenario": data.scenario, "state": "CREATED", "created_at": ts})

@app.get("/api/v1/sessions/{session_id}")
def get_session(session_id: str) -> Dict[str, Any]:
    init_db()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Session not found")
        return dict(row)

@app.post("/api/v1/sessions/{session_id}/transition")
def transition_session(session_id: str, req: SessionTransition) -> Dict[str, Any]:
    init_db()
    act = (req.action or req.target_state or req.state or "").strip().lower()
    transitions = {
        ("CREATED", "consent"): "CONSENTED",
        ("CONSENTED", "assign"): "ASSIGNED",
        ("ASSIGNED", "start"): "ACTIVE",
        ("ACTIVE", "pause"): "PAUSED",
        ("PAUSED", "resume"): "ACTIVE",
        ("ACTIVE", "complete"): "COMPLETED",
        ("PAUSED", "complete"): "COMPLETED",
    }
    with get_conn() as conn:
        row = conn.execute("SELECT state FROM sessions WHERE id = ?", (session_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Session not found")
        cur_state = row["state"].upper()
        if cur_state == "COMPLETED":
            raise HTTPException(status_code=409, detail="Session is in terminal COMPLETED state")
        next_state = transitions.get((cur_state, act))
        if not next_state:
            raise HTTPException(status_code=409, detail=f"Invalid transition {act} from {cur_state}")
        conn.execute("UPDATE sessions SET state = ? WHERE id = ?", (next_state, session_id))
        record_event(conn, "session-engine", "session", f"Session {session_id}: {cur_state} -> {next_state} ({act})")
        conn.commit()
    return {"id": session_id, "state": next_state}

@app.post("/api/v1/sessions/{session_id}/boundaries", status_code=status.HTTP_201_CREATED)
def add_boundary(session_id: str, data: BoundaryCreate) -> Dict[str, Any]:
    init_db()
    bid = f"bnd-{uuid.uuid4().hex[:8]}"
    ts = now_iso()
    action = data.action_on_match.upper()
    with get_conn() as conn:
        conn.execute("INSERT INTO boundaries (id, session_id, category, priority, rule_text, action_on_match, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", (bid, session_id, data.category, data.priority, data.rule_text, action, ts))
        conn.commit()
    return {"id": bid, "session_id": session_id, "category": data.category, "priority": data.priority, "rule_text": data.rule_text, "action": action, "action_on_match": action}

@app.post("/api/v1/sessions/{session_id}/boundary-evaluations")
def evaluate_boundaries(session_id: str, req: BoundaryEvalRequest) -> Dict[str, Any]:
    init_db()
    text = req.candidate_text.lower()
    with get_conn() as conn:
        rules = conn.execute("SELECT * FROM boundaries WHERE session_id = ? ORDER BY priority DESC", (session_id,)).fetchall()
    matched = [dict(r) for r in rules if r["rule_text"].lower() in text]
    top = matched[0] if matched else None
    winner = {"id": top["id"], "category": top["category"], "priority": top["priority"], "action": top["action_on_match"], "rule_text": top["rule_text"]} if top else {"action": "ALLOW"}
    return {"session_id": session_id, "matched_count": len(matched), "winning_boundary": winner, "matches": matched}

@app.post("/api/v1/sessions/{session_id}/memories", status_code=status.HTTP_201_CREATED)
def create_session_memory(session_id: str, data: SessionMemoryCreate) -> Dict[str, Any]:
    init_db()
    mid = f"smem-{uuid.uuid4().hex[:8]}"
    ts = now_iso()
    with get_conn() as conn:
        conn.execute("INSERT INTO memories (id, session_id, category, content, revision_no, deleted, created_at) VALUES (?, ?, ?, ?, 1, 0, ?)", (mid, session_id, data.category, data.content, ts))
        conn.commit()
    return {"id": mid, "session_id": session_id, "category": data.category, "content": data.content, "revision_no": 1, "deleted": False}

@app.patch("/api/v1/memories/{memory_id}")
def patch_session_memory(memory_id: str, data: SessionMemoryPatch) -> Dict[str, Any]:
    init_db()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM memories WHERE id = ?", (memory_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Memory not found")
        new_rev = int(row["revision_no"]) + 1
        conn.execute("UPDATE memories SET content = ?, revision_no = ? WHERE id = ?", (data.content, new_rev, memory_id))
        conn.commit()
    return {"id": memory_id, "session_id": row["session_id"], "category": row["category"], "content": data.content, "revision_no": new_rev, "deleted": bool(row["deleted"])}

@app.delete("/api/v1/memories/{memory_id}")
def delete_session_memory(memory_id: str) -> Dict[str, Any]:
    init_db()
    with get_conn() as conn:
        cur = conn.execute("UPDATE memories SET deleted = 1 WHERE id = ?", (memory_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Memory not found")
        conn.commit()
    return {"id": memory_id, "deleted": True}

@app.get("/api/v1/sessions/{session_id}/memories/active")
def list_active_session_memories(session_id: str) -> Dict[str, Any]:
    init_db()
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM memories WHERE session_id = ? AND deleted = 0 ORDER BY rowid ASC", (session_id,)).fetchall()
    return {"items": [dict(r) for r in rows]}

@app.post("/api/v1/protocols", status_code=status.HTTP_201_CREATED)
def create_protocol(data: ProtocolCreate) -> Dict[str, Any]:
    init_db()
    pid = f"proto-{uuid.uuid4().hex[:8]}"
    ts = now_iso()
    with get_conn() as conn:
        conn.execute("INSERT INTO protocols (id, project_id, version_label, title, status, locked, created_at) VALUES (?, ?, ?, ?, \x27DRAFT\x27, 0, ?)", (pid, data.project_id, data.version_label, data.title, ts))
        conn.commit()
    return {"id": pid, "project_id": data.project_id, "version_label": data.version_label, "title": data.title, "status": "DRAFT", "locked": False}

@app.patch("/api/v1/protocols/{protocol_id}")
def patch_protocol(protocol_id: str, data: ProtocolPatch) -> Dict[str, Any]:
    init_db()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM protocols WHERE id = ?", (protocol_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Protocol not found")
        if row["locked"]:
            raise HTTPException(status_code=409, detail="Approved protocol is immutable")
        new_status = (data.status or row["status"]).upper()
        locked = 1 if new_status == "APPROVED" else row["locked"]
        new_title = data.title if data.title is not None else row["title"]
        new_ver = data.version_label if data.version_label is not None else row["version_label"]
        conn.execute("UPDATE protocols SET title = ?, version_label = ?, status = ?, locked = ? WHERE id = ?", (new_title, new_ver, new_status, locked, protocol_id))
        conn.commit()
    return {"id": protocol_id, "title": new_title, "version_label": new_ver, "status": new_status, "locked": bool(locked)}

@app.get("/api/v1/analytics/summary")
def analytics_summary(project_id: Optional[str] = None) -> Dict[str, Any]:
    init_db()
    with get_conn() as conn:
        if project_id:
            rows = conn.execute("SELECT ts.total_score, ts.completion_status FROM task_scores ts JOIN sessions s ON ts.session_id = s.id WHERE s.project_id = ?", (project_id,)).fetchall()
        else:
            rows = conn.execute("SELECT total_score, completion_status FROM task_scores").fetchall()
    denom = len(rows)
    scored = [r["total_score"] for r in rows if r["total_score"] is not None]
    num = len(scored)
    mean_score = round(sum(scored) / num, 2) if num > 0 else 0.0
    return {"scored_tasks": {"numerator": num, "denominator": denom}, "mean_total_score": mean_score}

@app.post("/api/v1/exports")
def create_export(data: ExportCreate) -> Dict[str, Any]:
    init_db()
    with get_conn() as conn:
        rows = conn.execute("SELECT ts.* FROM task_scores ts JOIN sessions s ON ts.session_id = s.id WHERE s.project_id = ?", (data.project_id,)).fetchall()
    return {"export_id": f"exp-{uuid.uuid4().hex[:8]}", "project_id": data.project_id, "row_count": len(rows)}

@app.get("/api/v1/memory")
def get_memory() -> Dict[str, Any]:
    init_db()
    with get_conn() as conn:
        state = conn.execute("SELECT * FROM memory_state WHERE id = \x27default\x27").fetchone()
        events = conn.execute("SELECT * FROM memory_events ORDER BY created_at DESC LIMIT 20").fetchall()
    return {"content": state["content"] if state else "", "updated_at": state["updated_at"] if state else now_iso(), "events": [dict(e) for e in events]}

@app.post("/api/v1/memory")
def update_memory(data: MemoryUpdate, x_actor_id: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    t0 = time.perf_counter()
    init_db()
    ts = now_iso()
    lat = round((time.perf_counter() - t0) * 1000, 2)
    with get_conn() as conn:
        conn.execute("UPDATE memory_state SET content = ?, updated_at = ? WHERE id = \x27default\x27", (data.content.strip(), ts))
        conn.execute("INSERT INTO memory_events (id, label, detail, created_at) VALUES (?, ?, ?, ?)", (f"mem-{uuid.uuid4().hex[:8]}", "Citizen correction applied", data.content.strip(), ts))
        record_event(conn, x_actor_id or "system", "memory", f"Memory updated: {data.content.strip()[:80]}", lat)
        conn.commit()
    return get_memory()

@app.get("/api/v1/proposals")
def list_proposals() -> List[Dict[str, Any]]:
    init_db()
    with get_conn() as conn:
        return [dict(r) for r in conn.execute("SELECT * FROM proposals ORDER BY created_at DESC").fetchall()]

@app.post("/api/v1/proposals", status_code=status.HTTP_201_CREATED)
def create_proposal(data: ProposalCreate, x_actor_id: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    t0 = time.perf_counter()
    init_db()
    pid = f"prop-{uuid.uuid4().hex[:8]}"
    ts = now_iso()
    lat = round((time.perf_counter() - t0) * 1000, 2)
    with get_conn() as conn:
        author = x_actor_id or "unknown"
        conn.execute("INSERT INTO proposals (id, title, author, status, summary, rationale, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", (pid, data.title.strip(), author, "Revised", data.rationale.strip(), data.rationale.strip(), ts))
        record_event(conn, author, "codesign", f"Submitted proposal {pid}: {data.title.strip()}", lat)
        conn.commit()
    return {"id": pid, "title": data.title.strip(), "author": author, "status": "Revised", "summary": data.rationale.strip(), "rationale": data.rationale.strip()}

@app.patch("/api/v1/proposals/{proposal_id}")
def update_proposal_status(proposal_id: str, data: ProposalStatusUpdate, x_actor_id: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    init_db()
    with get_conn() as conn:
        cur = conn.execute("UPDATE proposals SET status = ? WHERE id = ?", (data.status, proposal_id))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Proposal not found")
        record_event(conn, x_actor_id or "system", "codesign", f"Proposal {proposal_id} set to {data.status}")
        conn.commit()
    return {"id": proposal_id, "status": data.status}

@app.post("/api/v1/ai/rag-chat")
def rag_chat(req: RagChatRequest) -> Dict[str, Any]:
    t0 = time.perf_counter()
    init_db()
    with get_conn() as conn:
        mem_row = conn.execute("SELECT content FROM memory_state WHERE id = 'default'").fetchone()
    active_mem = mem_row["content"] if mem_row else ""
    action = req.control_action or "Standard Evaluation"
    prompt = (
        "Use the following user-controlled memory only when relevant. "
        "Do not claim external sources, retrieved documents, or verified safety checks.\\n"
        f"Memory: {active_mem}\\nControl: {action}\\nUser: {req.query}"
    )
    ollama_reply = query_ollama(prompt)
    latency_ms = round((time.perf_counter() - t0) * 1000, 2)
    if ollama_reply:
        reply, provider, model_status = ollama_reply, "ollama-direct", "model_response"
    else:
        reply = "The configured AI model is unavailable. No model-generated answer or retrieval result was produced."
        provider, model_status = "unavailable", "unavailable"
    with get_conn() as conn:
        record_event(conn, "companion-engine", "ai-request",
                     f"Provider {provider}; control '{action}' ({latency_ms} ms)", latency_ms)
        conn.commit()
    return {
        "reply": reply, "provider": provider, "model_status": model_status,
        "retrieval_status": "not_implemented", "control_action": action,
        "latency_ms": latency_ms, "active_memory": active_mem,
        "citations": [], "guardrails": [],
        "notice": "Direct model prompting only; retrieval-grounded citations and independently verified guardrail evaluation are not implemented.",
    }

@app.get("/api/v1/audit")
def list_audit() -> List[Dict[str, Any]]:
    init_db()
    with get_conn() as conn:
        return [dict(r) for r in conn.execute("SELECT * FROM audit_events ORDER BY created_at DESC LIMIT 30").fetchall()]


# --- AEGIS Final Stage Live Analytics & Export Endpoints ---
from fastapi import Response
from pydantic import BaseModel, Field

class TaskScoreCreate(BaseModel):
    project_id: str = Field(default="proj-default", min_length=1)
    session_id: str = Field(default="sess-default", min_length=1)
    task_name: str = Field(default="Unlabelled task", min_length=1)
    comprehension: float = Field(default=0.0, ge=0.0, le=100.0)
    task_success: float = Field(default=0.0, ge=0.0, le=100.0)
    control_use: float = Field(default=0.0, ge=0.0, le=100.0)
    usability: float = Field(default=0.0, ge=0.0, le=100.0)
    withdrawn: bool = Field(default=False)
    protocol_version_id: Optional[str] = None
    task_code: str = "T1"
    completion_status: str = "COMPLETED"
    issue_recognition: int = Field(default=0, ge=0)
    action_choice: int = Field(default=0, ge=0)
    consequence_explanation: int = Field(default=0, ge=0)


# --- AEGIS V2 SAFE WITHDRAWN HELPER ---

def _ensure_task_scores_cols(conn) -> None:
    try:
        info = conn.execute("PRAGMA table_info(task_scores)").fetchall()
        cols = set()
        for c in info:
            try:
                cols.add(c["name"])
            except Exception:
                cols.add(c[1])
        if not cols:
            return
        needed = {
            "comprehension": "REAL NOT NULL DEFAULT 0",
            "agency": "REAL NOT NULL DEFAULT 0",
            "calibration": "REAL NOT NULL DEFAULT 0",
            "safety": "REAL NOT NULL DEFAULT 0",
            "withdrawn": "INTEGER NOT NULL DEFAULT 0",
        }
        for col_name, col_def in needed.items():
            if col_name not in cols:
                conn.execute(f"ALTER TABLE task_scores ADD COLUMN {col_name} {col_def}")
        conn.commit()
    except Exception:
        pass

def _row_is_withdrawn(row) -> bool:
    try:
        keys = list(row.keys())
    except Exception:
        keys = []
    if "withdrawn" in keys:
        try:
            return bool(int(row["withdrawn"] or 0))
        except Exception:
            return bool(row["withdrawn"])
    return False


# --- AEGIS V2 SAFE ROW ACCESS HELPER ---
def _row_val(row, key: str, default=0):
    try:
        keys = list(row.keys())
    except Exception:
        keys = []
    if key in keys:
        val = row[key]
        return default if val is None else val
    return default

def _row_is_withdrawn(row) -> bool:
    val = _row_val(row, "withdrawn", 0)
    try:
        return bool(int(val or 0))
    except Exception:
        return bool(val)

def _ensure_final_tables() -> None:
    db_path = os.environ.get("AEGIS_DB_PATH") or str(Path(__file__).resolve().parent.parent / "aegis.db")
    os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
    conn = sqlite3.connect(db_path)
    try:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS task_scores (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL,
                protocol_version_id TEXT NOT NULL DEFAULT 'not-applicable',
                task_code TEXT NOT NULL DEFAULT 'unspecified',
                completion_status TEXT NOT NULL DEFAULT 'COMPLETED',
                total_score INTEGER,
                created_at TEXT NOT NULL,
                project_id TEXT NOT NULL DEFAULT 'unspecified',
                task_name TEXT NOT NULL DEFAULT 'unspecified',
                comprehension REAL NOT NULL DEFAULT 0,
                task_success REAL NOT NULL DEFAULT 0,
                control_use REAL NOT NULL DEFAULT 0,
                usability REAL NOT NULL DEFAULT 0,
                withdrawn INTEGER NOT NULL DEFAULT 0
            )
        """)
        existing = {row[1] for row in conn.execute("PRAGMA table_info(task_scores)").fetchall()}
        migrations = {
            "project_id": "TEXT NOT NULL DEFAULT 'unspecified'",
            "task_name": "TEXT NOT NULL DEFAULT 'unspecified'",
            "comprehension": "REAL NOT NULL DEFAULT 0",
            "task_success": "REAL NOT NULL DEFAULT 0",
            "control_use": "REAL NOT NULL DEFAULT 0",
            "usability": "REAL NOT NULL DEFAULT 0",
            "withdrawn": "INTEGER NOT NULL DEFAULT 0",
        }
        for column, definition in migrations.items():
            if column not in existing:
                conn.execute(f"ALTER TABLE task_scores ADD COLUMN {column} {definition}")
        conn.commit()
    finally:
        conn.close()

def _get_db_conn() -> sqlite3.Connection:
    _ensure_final_tables()
    db_path = os.environ.get("AEGIS_DB_PATH") or str(Path(__file__).resolve().parent.parent / "aegis.db")
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    return conn

@app.post("/api/v1/task-scores", status_code=201)
def record_task_score(payload: TaskScoreCreate, x_actor_id: Optional[str] = Header(default=None)):
    conn = _get_db_conn()
    try:
        row_id = f"ts-{uuid.uuid4().hex[:8]}"
        now_iso = datetime.now(timezone.utc).isoformat()
        withdrawn = payload.withdrawn or payload.completion_status.upper() == "WITHDRAWN"
        legacy_score = payload.issue_recognition + payload.action_choice + payload.consequence_explanation
        has_legacy_score = any((payload.issue_recognition, payload.action_choice, payload.consequence_explanation))
        total_score = None if withdrawn else (
            legacy_score if has_legacy_score else int(round(
                payload.comprehension + payload.task_success + payload.control_use + payload.usability
            ))
        )
        completion = "WITHDRAWN" if withdrawn else payload.completion_status.upper()
        conn.execute(
            """
            INSERT INTO task_scores (
                id, session_id, protocol_version_id, task_code, completion_status, total_score,
                project_id, task_name, comprehension, task_success, control_use, usability, withdrawn, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                row_id, payload.session_id, payload.protocol_version_id or "not-applicable",
                payload.task_code, completion, total_score, payload.project_id, payload.task_name,
                payload.comprehension, payload.task_success, payload.control_use, payload.usability,
                1 if withdrawn else 0, now_iso,
            ),
        )
        record_event(conn, x_actor_id or "system", "analytics", f"Recorded task score {row_id}")
        conn.commit()
        return {
            "id": row_id,
            "project_id": payload.project_id,
            "session_id": payload.session_id,
            "task_name": payload.task_name,
            "comprehension": payload.comprehension,
            "task_success": payload.task_success,
            "control_use": payload.control_use,
            "usability": payload.usability,
            "withdrawn": withdrawn,
            "completion_status": completion,
            "total_score": total_score,
            "created_at": now_iso,
        }
    finally:
        conn.close()

@app.get("/api/v1/analytics/live-summary")
def get_live_analytics_summary():
    conn = _get_db_conn()
    try:
        _ensure_task_scores_cols(conn)
        rows = conn.execute("SELECT * FROM task_scores ORDER BY created_at DESC").fetchall()
        active_rows = [r for r in rows if not _row_is_withdrawn(r)]
        denom = len(active_rows)
        if active_rows:
            comp = round(sum(float(_row_val(r, "comprehension", 0.0)) for r in active_rows) / denom, 1)
            succ = round(sum(float(_row_val(r, "task_success", 0.0)) for r in active_rows) / denom, 1)
            ctrl = round(sum(float(_row_val(r, "control_use", 0.0)) for r in active_rows) / denom, 1)
            usab = round(sum(float(_row_val(r, "usability", 0.0)) for r in active_rows) / denom, 1)
        else:
            comp, succ, ctrl, usab = 0.0, 0.0, 0.0, 0.0

        withdrawn_count = sum(1 for r in rows if int(r["withdrawn"] or 0) == 1)
        return {
            "total_records": len(rows),
            "active_denominator": denom,
            "withdrawn_excluded": withdrawn_count,
            "comprehension": comp,
            "task_success": succ,
            "control_use": ctrl,
            "usability": usab,
            "recent_scores": [dict(r) for r in rows[:10]],
        }
    finally:
        conn.close()

@app.get("/api/v1/exports/analytics.json")
def export_analytics_json():
    summary = get_live_analytics_summary()
    return {
        "schema": "aegis.analytics.v1",
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "metrics": summary,
    }

@app.get("/api/v1/exports/analytics.csv")
def export_analytics_csv():
    summary = get_live_analytics_summary()
    csv_body = (
        "metric,value,active_denominator,withdrawn_excluded\n"
        f"comprehension,{summary['comprehension']},{summary['active_denominator']},{summary['withdrawn_excluded']}\n"
        f"task_success,{summary['task_success']},{summary['active_denominator']},{summary['withdrawn_excluded']}\n"
        f"control_use,{summary['control_use']},{summary['active_denominator']},{summary['withdrawn_excluded']}\n"
        f"usability,{summary['usability']},{summary['active_denominator']},{summary['withdrawn_excluded']}\n"
    )
    return Response(
        content=csv_body,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=aegis-analytics-report.csv"},
    )

@app.get("/api/v1/exports/manifest.json")
def export_governance_manifest():
    conn = _get_db_conn()
    try:
        tables = [
            r["name"]
            for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").fetchall()
        ]
        counts = {}
        for tbl in tables:
            counts[tbl] = int(conn.execute(f"SELECT COUNT(*) AS c FROM {tbl}").fetchone()["c"])
        return {
            "platform": "AEGIS",
            "protocol_version": "v1.0",
            "software_version": "1.0.0",
            "data_retention": "5 years",
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "sqlite_table_counts": counts,
        }
    finally:
        conn.close()