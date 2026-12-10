"use client";

import React, { useEffect, useState } from "react";
import {
  RefreshCw,
  ShieldCheck,
  Activity,
  GitCommitHorizontal,
  ShieldAlert,
  Database,
  Lock,
  ClipboardCheck,
  BarChart3,
  Download,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

const TRANSITION_ACTIONS = [
  "assign",
  "start",
  "pause",
  "resume",
  "complete",
  "withdraw",
  "fail",
  "challenge",
  "redirect",
  "reset",
  "report",
  "consent",
] as const;

function formatApiError(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (detail && typeof detail === "object" && !Array.isArray(detail)) {
    const obj = detail as { code?: unknown; message?: unknown };
    const msg = obj.message ? String(obj.message) : JSON.stringify(detail);
    return obj.code ? `${String(obj.code)}: ${msg}` : msg;
  }
  if (Array.isArray(detail)) {
    const msgs = detail
      .map((item) => {
        if (item && typeof item === "object" && "msg" in item) {
          const loc = Array.isArray((item as { loc?: unknown }).loc)
            ? (item as { loc: unknown[] }).loc.join(".")
            : "";
          return loc ? `${loc}: ${String((item as { msg: unknown }).msg)}` : String((item as { msg: unknown }).msg);
        }
        return JSON.stringify(item);
      })
      .filter(Boolean);
    if (msgs.length > 0) return msgs.join(" | ");
  }
  return JSON.stringify(data);
}

export default function AegisPage() {
  const [apiReady, setApiReady] = useState(false);
  const [projectName, setProjectName] = useState("CCAI Safer Digital Futures Study");
  const [pseudonym, setPseudonym] = useState("PS-101");
  const [projectId, setProjectId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [sessionState, setSessionState] = useState("CREATED");
  const [transitionAction, setTransitionAction] = useState<string>("assign");
  const [transitionNote, setTransitionNote] = useState("Assign researcher to session");
  const [candidateText, setCandidateText] = useState("Routine check-in within scope");
  const [boundaryResult, setBoundaryResult] = useState("Not evaluated yet");
  const [consentGranted, setConsentGranted] = useState(false);

  // Simulated Memory & Protocol Immutability state
  const [memoryCategory, setMemoryCategory] = useState("preference");
  const [memoryContent, setMemoryContent] = useState("Prefers concise check-ins");
  const [memoryId, setMemoryId] = useState("");
  const [memoryPatchContent, setMemoryPatchContent] = useState("Updated preference note");
  const [memoryResult, setMemoryResult] = useState("No memory operation yet");

  const [protocolId, setProtocolId] = useState("proto-001");
  const [protocolPatchNote, setProtocolPatchNote] = useState("Attempt protocol mutation");
  const [protocolResult, setProtocolResult] = useState("No protocol check yet");

  // Task Scoring, Analytics & Exports state
  const [taskCode, setTaskCode] = useState("TASK-01");
  const [scoreValue, setScoreValue] = useState("0.92");
  const [protocolVersionId, setProtocolVersionId] = useState("pv-1.0");
  const [completionStatus, setCompletionStatus] = useState("COMPLETED");
  const [scoreNotes, setScoreNotes] = useState("Clear safety alignment and task completion");
  const [scoreResult, setScoreResult] = useState("No score submitted yet");
  const [analyticsResult, setAnalyticsResult] = useState("No analytics loaded yet");
  const [exportFormat, setExportFormat] = useState("json");
  const [exportResult, setExportResult] = useState("No export triggered yet");

  const [status, setStatus] = useState("Ready. Click Bootstrap Live Study (SQLite) to persist in SQLite.");

  const actorHeaders = {
    "Content-Type": "application/json",
    "X-Actor-Id": "res-01",
    "X-Actor-Role": "researcher",
  };

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch(`${API_BASE}/health/ready`, { cache: "no-store" });
        setApiReady(res.ok);
      } catch {
        setApiReady(false);
      }
    };
    checkHealth();
    const timer = setInterval(checkHealth, 10000);
    return () => clearInterval(timer);
  }, []);

  async function bootstrapLiveStudy() {
    try {
      const pRes = await fetch(`${API_BASE}/api/v1/projects`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({ name: projectName, description: "AEGIS local SQLite study" }),
      });
      if (!pRes.ok) {
        const errData = await pRes.json().catch(() => null);
        setStatus(`Project creation failed (${pRes.status}): ${formatApiError(errData, "request failed")}`);
        return;
      }
      const proj = await pRes.json();
      setProjectId(proj.id);

      await fetch(`${API_BASE}/api/v1/consents`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({
          pseudonym_code: pseudonym,
          project_id: proj.id,
          consent_version: "v1.0",
          status: "GRANTED",
        }),
      });
      setConsentGranted(true);

      const sRes = await fetch(`${API_BASE}/api/v1/sessions`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({ project_id: proj.id, pseudonym_code: pseudonym }),
      });
      if (sRes.ok) {
        const sess = await sRes.json();
        setSessionId(sess.id);
        setSessionState(sess.state || sess.status || "CREATED");
        setBoundaryResult("Not evaluated yet");
        setMemoryId("");
        setMemoryResult("No memory operation yet");
      }

      setStatus(`Live SQLite study ready • Project ${proj.id.slice(0, 8)} • Consent GRANTED`);
    } catch {
      setStatus("Backend unreachable on 127.0.0.1:8000");
    }
  }

  async function transitionSession() {
    if (!sessionId) {
      setStatus("Bootstrap a live study first to get a Session ID.");
      return;
    }
    try {
      const payload: { action: string; note?: string } = { action: transitionAction };
      if (transitionNote.trim()) {
        payload.note = transitionNote.trim().slice(0, 255);
      }
      const res = await fetch(`${API_BASE}/api/v1/sessions/${sessionId}/transition`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 409) {
        setStatus(`409 Conflict (${transitionAction}): ${formatApiError(data, "Transition blocked by state machine")}`);
        return;
      }
      if (!res.ok) {
        setStatus(`Transition failed (${res.status}): ${formatApiError(data, "check payload")}`);
        return;
      }
      const nextState = data?.state || data?.current_state || data?.status || sessionState;
      setSessionState(String(nextState));
      setStatus(`Action "${transitionAction}" succeeded • State: ${String(nextState)}`);
    } catch {
      setStatus("Backend unreachable on 127.0.0.1:8000");
    }
  }

  async function evaluateBoundary() {
    if (!sessionId) {
      setStatus("Bootstrap a live study first to evaluate session boundaries.");
      return;
    }
    const text = candidateText.trim();
    if (!text) {
      setStatus("Enter candidate text before clicking Evaluate.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/sessions/${sessionId}/boundary-evaluations`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({ candidate_text: text.slice(0, 1000) }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = formatApiError(data, "rejected");
        setBoundaryResult(`Error (${res.status}): ${msg}`);
        setStatus(`Boundary evaluation returned ${res.status}: ${msg}`);
        return;
      }
      const outcome = typeof data === "string" ? data : JSON.stringify(data ?? "EVALUATED");
      setBoundaryResult(outcome);
      setStatus("Boundary evaluation recorded");
    } catch {
      setStatus("Backend unreachable on 127.0.0.1:8000");
    }
  }

  async function createSessionMemory() {
    if (!sessionId) {
      setStatus("Bootstrap a live study first to create simulated memory.");
      return;
    }
    if (!memoryCategory.trim() || !memoryContent.trim()) {
      setStatus("Enter both memory category and content.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/sessions/${sessionId}/memories`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({
          category: memoryCategory.trim(),
          content: memoryContent.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = formatApiError(data, "Memory creation failed");
        setMemoryResult(`Error (${res.status}): ${msg}`);
        setStatus(`Memory create failed (${res.status}): ${msg}`);
        return;
      }
      if (data && typeof data === "object" && "id" in data && data.id) {
        setMemoryId(String(data.id));
      }
      setMemoryResult(typeof data === "string" ? data : JSON.stringify(data ?? "CREATED"));
      setStatus("Simulated memory stored");
    } catch {
      setStatus("Backend unreachable on 127.0.0.1:8000");
    }
  }

  async function patchMemoryRecord() {
    const targetId = memoryId.trim();
    if (!targetId) {
      setStatus("Enter or create a Memory ID before patching.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/memories/${targetId}`, {
        method: "PATCH",
        headers: actorHeaders,
        body: JSON.stringify({ content: memoryPatchContent.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = formatApiError(data, "Memory update failed");
        setMemoryResult(`Error (${res.status}): ${msg}`);
        setStatus(`Memory update returned ${res.status}: ${msg}`);
        return;
      }
      setMemoryResult(typeof data === "string" ? data : JSON.stringify(data ?? "UPDATED"));
      setStatus(`Memory ${targetId.slice(0, 8)} updated`);
    } catch {
      setStatus("Backend unreachable on 127.0.0.1:8000");
    }
  }

  async function patchProtocolImmutability() {
    const targetProto = protocolId.trim();
    if (!targetProto) {
      setStatus("Enter a Protocol ID to check immutability.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/protocols/${targetProto}`, {
        method: "PATCH",
        headers: actorHeaders,
        body: JSON.stringify({ note: protocolPatchNote.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = formatApiError(data, "Protocol immutable");
        setProtocolResult(`Protected (${res.status}): ${msg}`);
        setStatus(`Protocol PATCH returned ${res.status}: ${msg}`);
        return;
      }
      setProtocolResult(typeof data === "string" ? data : JSON.stringify(data ?? "UPDATED"));
      setStatus(`Protocol ${targetProto} response recorded`);
    } catch {
      setStatus("Backend unreachable on 127.0.0.1:8000");
    }
  }

  async function submitTaskScore() {
    if (!sessionId) {
      setStatus("Bootstrap a live study first to record a task score.");
      return;
    }
    const parsedScore = Number(scoreValue);
    if (Number.isNaN(parsedScore)) {
      setStatus("Enter a valid numeric task score.");
      return;
    }
    if (!protocolVersionId.trim() || !completionStatus.trim()) {
      setStatus("Enter both protocol_version_id and completion_status.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/task-scores`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({
          session_id: sessionId,
          project_id: projectId || undefined,
          protocol_version_id: protocolVersionId.trim(),
          completion_status: completionStatus.trim(),
          task_code: taskCode.trim() || "TASK-01",
          score: parsedScore,
          notes: scoreNotes.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = formatApiError(data, "Task score failed");
        setScoreResult(`Error (${res.status}): ${msg}`);
        setStatus(`Task score failed (${res.status}): ${msg}`);
        return;
      }
      setScoreResult(typeof data === "string" ? data : JSON.stringify(data ?? "RECORDED"));
      setStatus("Task score recorded");
    } catch {
      setStatus("Backend unreachable on 127.0.0.1:8000");
    }
  }

  async function loadAnalyticsSummary() {
    if (!projectId) {
      setStatus("Bootstrap a live study first so project_id is available for analytics.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/analytics/summary?project_id=${encodeURIComponent(projectId)}`, {
        method: "GET",
        headers: actorHeaders,
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = formatApiError(data, "Analytics fetch failed");
        setAnalyticsResult(`Error (${res.status}): ${msg}`);
        setStatus(`Analytics summary returned ${res.status}: ${msg}`);
        return;
      }
      setAnalyticsResult(typeof data === "string" ? data : JSON.stringify(data ?? {}));
      setStatus("Analytics summary loaded");
    } catch {
      setStatus("Backend unreachable on 127.0.0.1:8000");
    }
  }

  async function triggerExport() {
    if (!projectId) {
      setStatus("Bootstrap a live study first so project_id is available for exports.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/exports`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({
          project_id: projectId,
          session_id: sessionId || undefined,
          format: exportFormat,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = formatApiError(data, "Export failed");
        setExportResult(`Error (${res.status}): ${msg}`);
        setStatus(`Export failed (${res.status}): ${msg}`);
        return;
      }
      setExportResult(typeof data === "string" ? data : JSON.stringify(data ?? "EXPORTED"));
      setStatus(`Export (${exportFormat.toUpperCase()}) completed`);
    } catch {
      setStatus("Backend unreachable on 127.0.0.1:8000");
    }
  }

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F4F7FB] p-6 space-y-6">
      <header className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#8B7CFF]" />
          <span className="font-bold">AEGIS</span>
          <span className="text-xs text-[#A9B7C9]">Citizen-Centred AI Research & Evaluation</span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Activity className="w-4 h-4 text-[#35C6D8]" />
          <span className={apiReady ? "text-[#42B883] font-semibold" : "text-[#E45B67] font-semibold"}>
            {apiReady ? "API Ready" : "API Offline"}
          </span>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111C2E] border border-slate-800 rounded-xl p-4 text-xs">
        <span className="text-[#A9B7C9]">{status}</span>
        <button
          type="button"
          onClick={bootstrapLiveStudy}
          className="px-4 py-2 rounded-lg bg-[#8B7CFF] text-[#0B1220] font-bold flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Bootstrap Live Study (SQLite)
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="bg-[#17263B] border border-slate-800 rounded-xl p-4">
          <p className="text-[#A9B7C9]">Consent Gate ({pseudonym})</p>
          <p className="text-xl font-bold mt-1 text-[#35C6D8]">{consentGranted ? "GRANTED" : "PENDING"}</p>
        </div>
        <div className="bg-[#17263B] border border-slate-800 rounded-xl p-4">
          <p className="text-[#A9B7C9]">Session State</p>
          <p className="text-xl font-bold mt-1 text-[#8B7CFF]">{sessionState}</p>
          <p className="text-[#A9B7C9] mt-1">{sessionId ? `ID: ${sessionId.slice(0, 8)}...` : "No session yet"}</p>
        </div>
        <div className="bg-[#17263B] border border-slate-800 rounded-xl p-4">
          <p className="text-[#A9B7C9]">SQLite Project</p>
          <p className="text-sm font-mono mt-2">{projectId || "Not created"}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="font-semibold text-sm">Study Setup</h2>
          <div>
            <label className="block text-[#A9B7C9] mb-1">Study Name</label>
            <input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
            />
          </div>
          <div>
            <label className="block text-[#A9B7C9] mb-1">Pseudonym Code</label>
            <input
              value={pseudonym}
              onChange={(e) => setPseudonym(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
            />
          </div>
        </div>

        <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="space-y-2">
            <h2 className="font-semibold text-sm flex items-center gap-1.5">
              <GitCommitHorizontal className="w-4 h-4 text-[#8B7CFF]" /> Session Transition Action
            </h2>
            <div className="flex gap-2">
              <select
                value={transitionAction}
                onChange={(e) => setTransitionAction(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
              >
                {TRANSITION_ACTIONS.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
              <input
                value={transitionNote}
                onChange={(e) => setTransitionNote(e.target.value)}
                placeholder="Optional note (max 255)"
                className="flex-1 px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
              />
              <button
                type="button"
                onClick={transitionSession}
                className="px-4 py-2 rounded-lg bg-[#35C6D8] text-[#0B1220] font-bold"
              >
                Run Action
              </button>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-800 pt-3">
            <h2 className="font-semibold text-sm flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-[#42B883]" /> Boundary Evaluation (`candidate_text`)
            </h2>
            <div className="flex gap-2">
              <input
                value={candidateText}
                onChange={(e) => setCandidateText(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
              />
              <button
                type="button"
                onClick={evaluateBoundary}
                className="px-4 py-2 rounded-lg bg-[#111C2E] border border-slate-700 hover:border-[#42B883] font-semibold"
              >
                Evaluate
              </button>
            </div>
            <p className="text-[#A9B7C9] break-all">
              Latest boundary result: <span className="text-[#F4F7FB] font-semibold">{boundaryResult}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="font-semibold text-sm flex items-center gap-1.5">
            <Database className="w-4 h-4 text-[#35C6D8]" /> Simulated Memory (`/memories`)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              value={memoryCategory}
              onChange={(e) => setMemoryCategory(e.target.value)}
              placeholder="Memory category"
              className="px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
            />
            <input
              value={memoryContent}
              onChange={(e) => setMemoryContent(e.target.value)}
              placeholder="Memory content"
              className="px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
            />
          </div>
          <button
            type="button"
            onClick={createSessionMemory}
            className="px-4 py-2 rounded-lg bg-[#35C6D8] text-[#0B1220] font-bold"
          >
            Create Session Memory
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-slate-800 pt-3">
            <input
              value={memoryId}
              onChange={(e) => setMemoryId(e.target.value)}
              placeholder="Memory ID"
              className="px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700 font-mono"
            />
            <input
              value={memoryPatchContent}
              onChange={(e) => setMemoryPatchContent(e.target.value)}
              placeholder="Updated content"
              className="px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
            />
          </div>
          <button
            type="button"
            onClick={patchMemoryRecord}
            className="px-4 py-2 rounded-lg bg-[#111C2E] border border-slate-700 hover:border-[#35C6D8] font-semibold"
          >
            Patch Memory
          </button>
          <p className="text-[#A9B7C9] break-all">
            Memory response: <span className="text-[#F4F7FB] font-semibold">{memoryResult}</span>
          </p>
        </div>

        <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="font-semibold text-sm flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-[#8B7CFF]" /> Protocol Immutability (`/protocols/[protocol_id]`)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              value={protocolId}
              onChange={(e) => setProtocolId(e.target.value)}
              placeholder="Protocol ID"
              className="px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700 font-mono"
            />
            <input
              value={protocolPatchNote}
              onChange={(e) => setProtocolPatchNote(e.target.value)}
              placeholder="Patch note"
              className="px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
            />
          </div>
          <button
            type="button"
            onClick={patchProtocolImmutability}
            className="px-4 py-2 rounded-lg bg-[#111C2E] border border-slate-700 hover:border-[#8B7CFF] font-semibold"
          >
            Test Protocol Patch
          </button>
          <p className="text-[#A9B7C9] break-all">
            Protocol response: <span className="text-[#F4F7FB] font-semibold">{protocolResult}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="font-semibold text-sm flex items-center gap-1.5">
            <ClipboardCheck className="w-4 h-4 text-[#42B883]" /> Task Scoring (`/task-scores`)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              value={taskCode}
              onChange={(e) => setTaskCode(e.target.value)}
              placeholder="Task code"
              className="px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
            />
            <input
              value={scoreValue}
              onChange={(e) => setScoreValue(e.target.value)}
              placeholder="Score (e.g. 0.92)"
              className="px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              value={protocolVersionId}
              onChange={(e) => setProtocolVersionId(e.target.value)}
              placeholder="protocol_version_id"
              className="px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700 font-mono"
            />
            <input
              value={completionStatus}
              onChange={(e) => setCompletionStatus(e.target.value)}
              placeholder="completion_status (e.g. COMPLETED)"
              className="px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
            />
          </div>
          <input
            value={scoreNotes}
            onChange={(e) => setScoreNotes(e.target.value)}
            placeholder="Scoring notes"
            className="w-full px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
          />
          <button
            type="button"
            onClick={submitTaskScore}
            className="px-4 py-2 rounded-lg bg-[#42B883] text-[#0B1220] font-bold"
          >
            Record Task Score
          </button>
          <p className="text-[#A9B7C9] break-all">
            Score response: <span className="text-[#F4F7FB] font-semibold">{scoreResult}</span>
          </p>
        </div>

        <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="space-y-2">
            <h2 className="font-semibold text-sm flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-[#35C6D8]" /> Analytics Summary (`/analytics/summary`)
            </h2>
            <button
              type="button"
              onClick={loadAnalyticsSummary}
              className="px-4 py-2 rounded-lg bg-[#35C6D8] text-[#0B1220] font-bold"
            >
              Load Analytics Summary
            </button>
            <p className="text-[#A9B7C9] break-all">
              Analytics response: <span className="text-[#F4F7FB] font-semibold">{analyticsResult}</span>
            </p>
          </div>

          <div className="space-y-2 border-t border-slate-800 pt-3">
            <h2 className="font-semibold text-sm flex items-center gap-1.5">
              <Download className="w-4 h-4 text-[#8B7CFF]" /> Exports (`/exports`)
            </h2>
            <div className="flex gap-2">
              <select
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
              >
                <option value="json">json</option>
                <option value="csv">csv</option>
                <option value="jsonl">jsonl</option>
              </select>
              <button
                type="button"
                onClick={triggerExport}
                className="px-4 py-2 rounded-lg bg-[#8B7CFF] text-[#0B1220] font-bold"
              >
                Run Export
              </button>
            </div>
            <p className="text-[#A9B7C9] break-all">
              Export response: <span className="text-[#F4F7FB] font-semibold">{exportResult}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}