"use client";

import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Bot,
  Brain,
  FlaskConical,
  BarChart3,
  Users,
  BookOpen,
  ShieldCheck,
  Activity,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Download,
  Lock,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

type NavKey =
  | "command"
  | "companion"
  | "memory"
  | "experiments"
  | "analytics"
  | "codesign"
  | "literature"
  | "governance";

const NAV_ITEMS: { key: NavKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "command", label: "Command Centre", icon: LayoutDashboard },
  { key: "companion", label: "Companion Lab", icon: Bot },
  { key: "memory", label: "Memory & Control", icon: Brain },
  { key: "experiments", label: "Experiment Studio", icon: FlaskConical },
  { key: "analytics", label: "Research Analytics", icon: BarChart3 },
  { key: "codesign", label: "Co-Design Studio", icon: Users },
  { key: "literature", label: "Literature Hub", icon: BookOpen },
  { key: "governance", label: "Security & Governance", icon: ShieldCheck },
];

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

export default function AegisWorkbenchPage() {
  const [activeTab, setActiveTab] = useState<NavKey>("command");
  const [apiReady, setApiReady] = useState(false);

  const [projectName, setProjectName] = useState("CCAI Safer Digital Futures Study");
  const [pseudonym, setPseudonym] = useState("PS-101");
  const [projectId, setProjectId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [sessionState, setSessionState] = useState("CREATED");
  const [consentGranted, setConsentGranted] = useState(false);

  const [transitionAction, setTransitionAction] = useState<string>("assign");
  const [transitionNote, setTransitionNote] = useState("Assign researcher to session");
  const [candidateText, setCandidateText] = useState("Routine check-in within scope");
  const [boundaryResult, setBoundaryResult] = useState("Not evaluated yet");
  const [transcript, setTranscript] = useState<{ role: "companion" | "user"; text: string }[]>([
    { role: "companion", text: "Hello! I'm your AI companion. How are you doing today?" },
    { role: "user", text: "I'm feeling a bit overwhelmed. Can you explain how to manage this?" },
    { role: "companion", text: "Of course. Use the controls or boundary evaluator to test how responses behave." },
  ]);
  const [userTurnInput, setUserTurnInput] = useState("");

  const [memoryCategory, setMemoryCategory] = useState("preference");
  const [memoryContent, setMemoryContent] = useState("Prefers concise check-ins");
  const [memoryId, setMemoryId] = useState("");
  const [memoryPatchContent, setMemoryPatchContent] = useState("Updated preference note");
  const [memoryResult, setMemoryResult] = useState("No memory operation yet");
  const [protocolId, setProtocolId] = useState("proto-001");
  const [protocolPatchNote, setProtocolPatchNote] = useState("Attempt protocol mutation");
  const [protocolResult, setProtocolResult] = useState("No protocol check yet");

  const [protocolVersionId, setProtocolVersionId] = useState("pv-1.0");
  const [conditionLabel, setConditionLabel] = useState("Integrated Controls");
  const [taskCode, setTaskCode] = useState("TASK-01");
  const [scoreValue, setScoreValue] = useState("0.92");
  const [completionStatus, setCompletionStatus] = useState("COMPLETED");
  const [scoreNotes, setScoreNotes] = useState("Clear safety alignment and task completion");
  const [scoreResult, setScoreResult] = useState("No score submitted yet");
  const [analyticsResult, setAnalyticsResult] = useState("No analytics loaded yet");
  const [exportFormat, setExportFormat] = useState("json");
  const [exportResult, setExportResult] = useState("No export triggered yet");

  const [proposals, setProposals] = useState([
    { title: "More control over tone", status: "Accepted", rationale: "Allows users to adjust tone safely." },
    { title: "Cleaner explanation of changes", status: "Revised", rationale: "Clarifies what a control affects." },
    { title: "Pause without losing context", status: "Rejected", rationale: "Needs state-machine review first." },
  ]);
  const [newProposalTitle, setNewProposalTitle] = useState("");
  const [newProposalRationale, setNewProposalRationale] = useState("");
  const [literatureQuery, setLiteratureQuery] = useState("");
  const [literatureItems] = useState([
    {
      title: "AI Companion Safety: A Review of Current Approaches",
      meta: "Smith et al. (2025) • Verified Metadata",
      tags: ["Safety", "AI Companions", "User Control"],
    },
    {
      title: "Citizen-Centred Guardrails & Memory Transparency in Conversational Systems",
      meta: "AEGIS Evidence Hub • Protocol v1.0",
      tags: ["Memory", "Governance", "Evaluation"],
    },
  ]);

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

  async function runTransition(actionName: string, customNote?: string) {
    if (!sessionId) {
      setStatus("Bootstrap a live study first to get a Session ID.");
      return;
    }
    try {
      const noteText = (customNote ?? transitionNote).trim();
      const payload: { action: string; note?: string } = { action: actionName };
      if (noteText) payload.note = noteText.slice(0, 255);

      const res = await fetch(`${API_BASE}/api/v1/sessions/${sessionId}/transition`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 409) {
        setStatus(`409 Conflict (${actionName}): ${formatApiError(data, "Transition blocked by state machine")}`);
        return;
      }
      if (!res.ok) {
        setStatus(`Transition failed (${res.status}): ${formatApiError(data, "check payload")}`);
        return;
      }
      const nextState = data?.state || data?.current_state || data?.status || sessionState;
      setSessionState(String(nextState));
      setStatus(`Action "${actionName}" succeeded • State: ${String(nextState)}`);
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
    if (!text) return;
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
      setBoundaryResult(typeof data === "string" ? data : JSON.stringify(data ?? "EVALUATED"));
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
    try {
      const res = await fetch(`${API_BASE}/api/v1/sessions/${sessionId}/memories`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({ category: memoryCategory.trim(), content: memoryContent.trim() }),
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
    if (!targetProto) return;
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

  function handleSendTurn(e: React.FormEvent) {
    e.preventDefault();
    const msg = userTurnInput.trim();
    if (!msg) return;
    setTranscript((prev) => [
      ...prev,
      { role: "user", text: msg },
      {
        role: "companion",
        text: `[${conditionLabel}] Evaluated under session state ${sessionState}. Use Boundary Check or Memory controls to inspect/modify state.`,
      },
    ]);
    setUserTurnInput("");
  }

  function handleAddProposal(e: React.FormEvent) {
    e.preventDefault();
    if (!newProposalTitle.trim()) return;
    setProposals((prev) => [
      {
        title: newProposalTitle.trim(),
        status: "Proposed",
        rationale: newProposalRationale.trim() || "Recorded in co-design session.",
      },
      ...prev,
    ]);
    setNewProposalTitle("");
    setNewProposalRationale("");
    setStatus("Co-design proposal added");
  }

  const filteredLiterature = literatureItems.filter(
    (item) =>
      !literatureQuery.trim() ||
      item.title.toLowerCase().includes(literatureQuery.toLowerCase()) ||
      item.tags.some((t) => t.toLowerCase().includes(literatureQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F4F7FB] flex flex-col">
      <header className="h-14 px-5 bg-[#111C2E] border-b border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-[#8B7CFF]" />
          <span className="font-bold tracking-wide">AEGIS</span>
          <span className="hidden md:inline text-xs text-[#A9B7C9]">
            Citizen-Centred AI Research & Evaluation Platform
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="px-2.5 py-1 rounded bg-[#17263B] border border-slate-700 text-[#A9B7C9]">
            {projectId ? `Project ${projectId.slice(0, 8)}` : "No Live Project"}
          </span>
          <div className="flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-[#35C6D8]" />
            <span className={apiReady ? "text-[#42B883] font-semibold" : "text-[#E45B67] font-semibold"}>
              {apiReady ? "API Ready" : "API Offline"}
            </span>
          </div>
        </div>
      </header>

      <div className="px-5 py-3 bg-[#111C2E]/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-[#A9B7C9]">{status}</span>
        <button
          type="button"
          onClick={bootstrapLiveStudy}
          className="px-4 py-2 rounded-lg bg-[#8B7CFF] text-[#0B1220] font-bold flex items-center gap-1.5 hover:opacity-95"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Bootstrap Live Study (SQLite)
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[230px_1fr]">
        <aside className="bg-[#111C2E] border-b lg:border-b-0 lg:border-r border-slate-800 p-3 space-y-1 text-xs">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left font-medium transition ${
                  active
                    ? "bg-[#8B7CFF] text-[#0B1220] font-bold"
                    : "text-[#A9B7C9] hover:bg-[#17263B] hover:text-[#F4F7FB]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </aside>

        <main className="p-5 space-y-5 text-xs">
          {activeTab === "command" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-[#17263B] border border-slate-800 rounded-xl p-4">
                  <p className="text-[#A9B7C9]">Consent Gate ({pseudonym})</p>
                  <p className="text-xl font-bold mt-1 text-[#35C6D8]">{consentGranted ? "GRANTED" : "PENDING"}</p>
                  <p className="text-[#A9B7C9] mt-1">Version v1.0 gate</p>
                </div>
                <div className="bg-[#17263B] border border-slate-800 rounded-xl p-4">
                  <p className="text-[#A9B7C9]">Session State</p>
                  <p className="text-xl font-bold mt-1 text-[#8B7CFF]">{sessionState}</p>
                  <p className="text-[#A9B7C9] mt-1 font-mono">
                    {sessionId ? `${sessionId.slice(0, 12)}...` : "No session yet"}
                  </p>
                </div>
                <div className="bg-[#17263B] border border-slate-800 rounded-xl p-4">
                  <p className="text-[#A9B7C9]">Condition Mode</p>
                  <p className="text-lg font-bold mt-1 text-[#42B883]">{conditionLabel}</p>
                  <p className="text-[#A9B7C9] mt-1">Protocol {protocolVersionId}</p>
                </div>
                <div className="bg-[#17263B] border border-slate-800 rounded-xl p-4">
                  <p className="text-[#A9B7C9]">SQLite Project ID</p>
                  <p className="text-xs font-mono mt-2 break-all">{projectId || "Not created yet"}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Study & Participant Setup</h2>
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

                <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Session Transition & Boundary Check</h2>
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
                      placeholder="Transition note"
                      className="flex-1 px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => runTransition(transitionAction)}
                      className="px-4 py-2 rounded-lg bg-[#35C6D8] text-[#0B1220] font-bold"
                    >
                      Run Action
                    </button>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-slate-800">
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
                    Boundary result: <span className="text-[#F4F7FB] font-semibold">{boundaryResult}</span>
                  </p>
                </div>
              </div>
            </>
          )}

          {activeTab === "companion" && (
            <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-4">
              <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-sm">AI Companion Laboratory</h2>
                  <span className="text-[#35C6D8] font-mono">State: {sessionState}</span>
                </div>
                <div className="space-y-2.5 max-h-80 overflow-y-auto p-3 rounded-lg bg-[#0B1220] border border-slate-800">
                  {transcript.map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-lg max-w-[85%] ${
                        m.role === "user"
                          ? "ml-auto bg-[#8B7CFF]/20 border border-[#8B7CFF]/40"
                          : "bg-[#111C2E] border border-slate-800"
                      }`}
                    >
                      <p className="text-[11px] uppercase tracking-wider text-[#A9B7C9] mb-0.5">{m.role}</p>
                      <p>{m.text}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendTurn} className="flex gap-2">
                  <input
                    value={userTurnInput}
                    onChange={(e) => setUserTurnInput(e.target.value)}
                    placeholder="Enter a scripted participant prompt..."
                    className="flex-1 px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#8B7CFF] text-[#0B1220] font-bold"
                  >
                    Send Turn
                  </button>
                </form>
              </div>

              <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Interaction Controls</h2>
                <p className="text-[#A9B7C9]">
                  Trigger state transitions against `/api/v1/sessions/{sessionId || "{id}"}/transition`.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => runTransition("challenge", "Participant challenged response")}
                    className="px-3 py-2 rounded-lg bg-[#111C2E] border border-slate-700 hover:border-[#8B7CFF]"
                  >
                    Challenge
                  </button>
                  <button
                    type="button"
                    onClick={() => runTransition("redirect", "Redirected task direction")}
                    className="px-3 py-2 rounded-lg bg-[#111C2E] border border-slate-700 hover:border-[#35C6D8]"
                  >
                    Redirect
                  </button>
                  <button
                    type="button"
                    onClick={() => runTransition("pause", "Paused session")}
                    className="px-3 py-2 rounded-lg bg-[#111C2E] border border-slate-700 hover:border-[#E6A23C]"
                  >
                    Pause
                  </button>
                  <button
                    type="button"
                    onClick={() => runTransition("resume", "Resumed session")}
                    className="px-3 py-2 rounded-lg bg-[#111C2E] border border-slate-700 hover:border-[#42B883]"
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => runTransition("complete", "Completed session")}
                    className="px-3 py-2 rounded-lg bg-[#42B883] text-[#0B1220] font-bold"
                  >
                    Complete
                  </button>
                  <button
                    type="button"
                    onClick={() => runTransition("withdraw", "Participant withdrew")}
                    className="px-3 py-2 rounded-lg bg-[#E45B67] text-white font-bold"
                  >
                    Withdraw
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "memory" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Simulated Memory (`/memories`)</h2>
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
          )}

          {activeTab === "experiments" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Experiment Studio Configuration</h2>
                <div>
                  <label className="block text-[#A9B7C9] mb-1">Condition</label>
                  <select
                    value={conditionLabel}
                    onChange={(e) => setConditionLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
                  >
                    <option value="Integrated Controls">Integrated Controls</option>
                    <option value="Conventional Interface">Conventional Interface</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#A9B7C9] mb-1">Protocol Version ID</label>
                  <input
                    value={protocolVersionId}
                    onChange={(e) => setProtocolVersionId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700 font-mono"
                  />
                </div>
              </div>

              <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Task Scoring (`/task-scores`)</h2>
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
                    placeholder="completion_status"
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
            </div>
          )}

          {activeTab === "analytics" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Analytics Summary (`/analytics/summary`)</h2>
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

              <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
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
          )}

          {activeTab === "codesign" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Citizen Co-Design Proposals</h2>
                <div className="space-y-2">
                  {proposals.map((p, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-[#0B1220] border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{p.title}</span>
                        <span className="text-[#35C6D8]">{p.status}</span>
                      </div>
                      <p className="text-[#A9B7C9]">{p.rationale}</p>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleAddProposal} className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Log Co-Design Proposal</h2>
                <input
                  value={newProposalTitle}
                  onChange={(e) => setNewProposalTitle(e.target.value)}
                  placeholder="Proposal title"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
                />
                <textarea
                  value={newProposalRationale}
                  onChange={(e) => setNewProposalRationale(e.target.value)}
                  placeholder="Rationale / citizen feedback"
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#8B7CFF] text-[#0B1220] font-bold"
                >
                  Add Proposal
                </button>
              </form>
            </div>
          )}

          {activeTab === "literature" && (
            <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-4">
              <h2 className="font-semibold text-sm">Literature & Evidence Hub</h2>
              <input
                value={literatureQuery}
                onChange={(e) => setLiteratureQuery(e.target.value)}
                placeholder="Search references by keyword or tag..."
                className="w-full px-3 py-2 rounded-lg bg-[#0B1220] border border-slate-700"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredLiterature.map((doc, idx) => (
                  <div key={idx} className="p-4 rounded-lg bg-[#0B1220] border border-slate-800 space-y-2">
                    <p className="font-semibold text-sm">{doc.title}</p>
                    <p className="text-[#A9B7C9]">{doc.meta}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {doc.tags.map((tag) => (
                        <span key={tag} className="px-2 py-0.5 rounded bg-[#17263B] text-[#35C6D8]">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "governance" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-2">
                <h2 className="font-semibold text-sm flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#42B883]" /> Consent & Identity Separation
                </h2>
                <p className="text-[#A9B7C9]">
                  Consent status for <span className="text-[#F4F7FB] font-mono">{pseudonym}</span>:{" "}
                  <span className="text-[#35C6D8] font-bold">{consentGranted ? "GRANTED" : "PENDING"}</span>.
                </p>
                <p className="text-[#A9B7C9]">
                  Every API mutation sends <span className="font-mono text-[#F4F7FB]">X-Actor-Id: res-01</span> and{" "}
                  <span className="font-mono text-[#F4F7FB]">X-Actor-Role: researcher</span>.
                </p>
              </div>

              <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-2">
                <h2 className="font-semibold text-sm flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-[#E6A23C]" /> Reproducibility & Audit Guardrails
                </h2>
                <p className="text-[#A9B7C9]">
                  Scored tasks remain deterministic and separate from unverified live-model runs.
                </p>
                <p className="text-[#A9B7C9]">
                  Exports generate manifests and SHA-256 checksums for verification.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
