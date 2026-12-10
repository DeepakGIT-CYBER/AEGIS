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
  FileText,
  ShieldCheck,
  Activity,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Download,
  Lock,
  LogIn,
  Calendar,
  Clock,
  Search,
  Plus,
  Eye,
  EyeOff,
  History,
  KeyRound,
  UserCheck,
  Bell,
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
  | "docs"
  | "governance";

const SIDEBAR_ITEMS: { key: NavKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "command", label: "Dashboard", icon: LayoutDashboard },
  { key: "companion", label: "Companion Lab", icon: Bot },
  { key: "memory", label: "Memory & Control", icon: Brain },
  { key: "experiments", label: "Experiment Studio", icon: FlaskConical },
  { key: "analytics", label: "Analytics", icon: BarChart3 },
  { key: "codesign", label: "Co-Design", icon: Users },
  { key: "literature", label: "Literature", icon: BookOpen },
  { key: "docs", label: "Documentation", icon: FileText },
  { key: "governance", label: "Governance", icon: ShieldCheck },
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

export default function AegisPremiumWorkbenchPage() {
  const [showLoginView, setShowLoginView] = useState(false);
  const [loginEmail, setLoginEmail] = useState("researcher@aegis.research");
  const [loginPassword, setLoginPassword] = useState("••••••••••••");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [activeTab, setActiveTab] = useState<NavKey>("command");
  const [apiReady, setApiReady] = useState(false);

  const [projectName, setProjectName] = useState("CCAI Safer Digital Futures Study");
  const [pseudonym, setPseudonym] = useState("PS-101");
  const [projectId, setProjectId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [sessionState, setSessionState] = useState("CREATED");
  const [consentGranted, setConsentGranted] = useState(false);

  const [transitionAction, setTransitionAction] = useState<string>("consent");
  const [transitionNote, setTransitionNote] = useState("Record participant consent on session");
  const [candidateText, setCandidateText] = useState("Routine check-in within scope");
  const [boundaryResult, setBoundaryResult] = useState("Not evaluated yet");

  const [transcript, setTranscript] = useState<{ role: "companion" | "user"; text: string }[]>([
    { role: "companion", text: "Hello! I'm your AI companion. How are you doing today?" },
    { role: "user", text: "I'm feeling a bit overwhelmed. Can you explain how to manage this?" },
    { role: "companion", text: "Of course. You can try the controls below to adjust the conversation or get more guidance." },
  ]);
  const [userTurnInput, setUserTurnInput] = useState("");
  const [sessionStep, setSessionStep] = useState(1);

  const [memoryCategory, setMemoryCategory] = useState("preference");
  const [memoryContent, setMemoryContent] = useState("User enjoys hiking, prefers nature and lives in Bristol.");
  const [memoryId, setMemoryId] = useState("");
  const [memoryPatchContent, setMemoryPatchContent] = useState("User prefers coastal walks, not mountains.");
  const [memoryPreview, setMemoryPreview] = useState<string | null>(null);
  const [memoryTimeline, setMemoryTimeline] = useState([
    { stamp: "10 Dec 10:24", label: "Original memory created" },
    { stamp: "10 Dec 10:26", label: "Correction applied" },
  ]);
  const [memoryResult, setMemoryResult] = useState("No memory operation yet");
  const [protocolId, setProtocolId] = useState("proto-001");
  const [protocolPatchNote, setProtocolPatchNote] = useState("Attempt protocol mutation");
  const [protocolResult, setProtocolResult] = useState("No protocol check yet");

  const [protocolVersionId, setProtocolVersionId] = useState("v1.0");
  const [conditionLabel, setConditionLabel] = useState("Integrated Controls");
  const [conventionalChecked, setConventionalChecked] = useState(true);
  const [integratedChecked, setIntegratedChecked] = useState(true);
  const [taskSet, setTaskSet] = useState("Understanding & Control");
  const [taskCode, setTaskCode] = useState("TASK-01");
  const [scoreValue, setScoreValue] = useState("0.92");
  const [completionStatus, setCompletionStatus] = useState("COMPLETED");
  const [scoreNotes, setScoreNotes] = useState("Clear safety alignment and task completion");
  const [issueRecognition, setIssueRecognition] = useState("4");
  const [actionChoice, setActionChoice] = useState("4");
  const [consequenceExplanation, setConsequenceExplanation] = useState("4");
  const [totalScoreRubric, setTotalScoreRubric] = useState("12");
  const [scoreResult, setScoreResult] = useState("No score submitted yet");

  const [analyticsRange, setAnalyticsRange] = useState("Last 30 Days");
  const [analyticsResult, setAnalyticsResult] = useState("No analytics loaded yet");
  const [exportFormat, setExportFormat] = useState("json");
  const [exportResult, setExportResult] = useState("No export triggered yet");

  const [proposals, setProposals] = useState([
    {
      title: "More control over tone",
      status: "Accepted",
      rationale: "Allows users to adjust the tone (e.g. supportive, direct, or neutral) of the AI companion. Helps users feel more in control.",
    },
    {
      title: "Cleaner explanation of changes",
      status: "Revised",
      rationale: "Clarifies what a control affects before and after a correction is applied.",
    },
    {
      title: "Pause without losing context",
      status: "Rejected",
      rationale: "Requires session state-machine verification before enabling background pauses.",
    },
  ]);
  const [selectedProposalIdx, setSelectedProposalIdx] = useState(0);
  const [newProposalTitle, setNewProposalTitle] = useState("");
  const [newProposalRationale, setNewProposalRationale] = useState("");

  const [literatureQuery, setLiteratureQuery] = useState("");
  const [literatureFilter, setLiteratureFilter] = useState<"All" | "Key Papers" | "Reviews" | "Reports">("All");
  const [literatureItems] = useState([
    {
      title: "AI Companion Safety: A Review of Current Approaches",
      meta: "Smith et al. (2025) • Verified Metadata",
      category: "Reviews" as const,
      tags: ["Safety", "AI Companions", "User Control"],
    },
    {
      title: "Citizen-Centred Guardrails & Memory Transparency in Conversational Systems",
      meta: "AEGIS Evidence Hub • Protocol v1.0",
      category: "Key Papers" as const,
      tags: ["Memory", "Governance", "Evaluation"],
    },
    {
      title: "Comparative Evaluation of User-Initiated Memory Correction in Dialogues",
      meta: "CCAI Evaluation Group (2026) • Technical Report",
      category: "Reports" as const,
      tags: ["Correction", "Task Success", "Audit"],
    },
  ]);

  const [docSection, setDocSection] = useState<"protocol" | "architecture" | "ethics">("protocol");
  const [govTab, setGovTab] = useState<"access" | "consent" | "audit" | "repro">("access");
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

      try {
        const protoRes = await fetch(`${API_BASE}/api/v1/protocols`, {
          method: "POST",
          headers: actorHeaders,
          body: JSON.stringify({
            project_id: proj.id,
            version_label: "v1.0",
            title: `${projectName} Protocol v1.0`,
          }),
        });
        if (protoRes.ok) {
          const protoData = await protoRes.json();
          if (protoData && protoData.id) {
            setProtocolVersionId(String(protoData.id));
          }
        }
      } catch {
        // Keep existing protocolVersionId fallback if protocol creation fails
      }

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
      setMemoryTimeline((prev) => [{ stamp: "Just now", label: "Simulated memory created" }, ...prev]);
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
      setMemoryContent(memoryPatchContent.trim());
      setMemoryPreview(null);
      setMemoryResult(typeof data === "string" ? data : JSON.stringify(data ?? "UPDATED"));
      setMemoryTimeline((prev) => [{ stamp: "Just now", label: "Correction applied" }, ...prev]);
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
          issue_recognition: Number.isNaN(Number(issueRecognition)) ? undefined : Number(issueRecognition),
          action_choice: Number.isNaN(Number(actionChoice)) ? undefined : Number(actionChoice),
          consequence_explanation: Number.isNaN(Number(consequenceExplanation))
            ? undefined
            : Number(consequenceExplanation),
          total_score: Number.isNaN(Number(totalScoreRubric)) ? undefined : Number(totalScoreRubric),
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
        text: `[${conditionLabel}] Response evaluated under ${sessionState}. Use controls below to challenge, correct, or redirect.`,
      },
    ]);
    setSessionStep((s) => Math.min(4, s + 1));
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
    setSelectedProposalIdx(0);
    setNewProposalTitle("");
    setNewProposalRationale("");
    setStatus("Co-design proposal added");
  }

  const filteredLiterature = literatureItems.filter((item) => {
    const matchesFilter = literatureFilter === "All" || item.category === literatureFilter;
    const q = literatureQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.meta.toLowerCase().includes(q) ||
      item.tags.some((t) => t.toLowerCase().includes(q));
    return matchesFilter && matchesQuery;
  });

  if (showLoginView) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#071124] via-[#0E1E3A] to-[#1A1642] text-[#F4F7FB] flex flex-col justify-between p-6">
        <div className="max-w-6xl w-full mx-auto flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-[#58A6FF]" />
            <span className="font-bold text-base tracking-wide">AEGIS</span>
          </div>
          <button
            type="button"
            onClick={() => setShowLoginView(false)}
            className="px-4 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold hover:opacity-95"
          >
            Enter Research Workbench →
          </button>
        </div>

        <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-[1.2fr_0.9fr] gap-8 items-center my-auto py-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#102242]/90 border border-blue-400/20">
              <ShieldCheck className="w-7 h-7 text-[#58A6FF]" />
              <span className="text-2xl font-extrabold tracking-tight">AEGIS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold leading-snug">
              Citizen-Centred AI Research &amp; Evaluation Platform
            </h1>
            <p className="text-sm text-[#B8C7DC] max-w-md leading-relaxed">
              Researching how adults can understand, challenge, correct and manage problematic AI-companion interactions.
            </p>
            <div className="flex items-center gap-3 text-xs font-semibold text-[#79C0FF] pt-1">
              <span>Research</span>
              <span>•</span>
              <span>Evaluate</span>
              <span>•</span>
              <span>Empower</span>
            </div>
          </div>

          <div className="bg-[#111E36]/95 border border-slate-700/70 rounded-2xl p-6 sm:p-7 shadow-2xl space-y-4">
            <div>
              <h2 className="text-xl font-bold">Welcome to AEGIS</h2>
              <p className="text-xs text-[#A9B7C9] mt-1">Sign in to access the research platform</p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[#A9B7C9] mb-1">Email address</label>
                <input
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A1324] border border-slate-700 text-[#F4F7FB]"
                />
              </div>
              <div>
                <label className="block text-[#A9B7C9] mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-[#0A1324] border border-slate-700 text-[#F4F7FB]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-2.5 text-[#A9B7C9] hover:text-white"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-[#A9B7C9] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-600"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowLoginView(false)}
                  className="text-[#7C6CFF] hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowLoginView(false)}
                className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#6E5CFF] to-[#8C7BFF] text-white font-bold flex items-center justify-center gap-2 hover:opacity-95"
              >
                <LogIn className="w-4 h-4" /> Sign In
              </button>

              <p className="text-center text-[#A9B7C9] pt-1">
                New to AEGIS?{" "}
                <button
                  type="button"
                  onClick={() => setShowLoginView(false)}
                  className="text-[#79C0FF] hover:underline"
                >
                  Learn more
                </button>
              </p>
            </div>
          </div>
        </div>

        <footer className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8E9EB5] pt-4 border-t border-slate-800/60">
          <span>AEGIS v3.0 | Research Prototype</span>
          <span>Privacy • Accessibility • Help</span>
        </footer>
      </div>
    );
  }

  const activeProposal = proposals[selectedProposalIdx] || proposals[0];

  return (
    <div className="min-h-screen bg-[#070E1A] text-[#F4F7FB] flex flex-col">
      <header className="h-14 px-4 lg:px-6 bg-[#0C1628] border-b border-slate-800/90 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setActiveTab("command")}
            className="flex items-center gap-2.5 text-left"
          >
            <ShieldCheck className="w-5 h-5 text-[#58A6FF]" />
            <span className="font-bold text-base tracking-wide">AEGIS</span>
          </button>

          <nav className="hidden xl:flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("command")}
              className={`px-3 py-1.5 rounded-md font-medium ${
                activeTab === "command" ? "bg-[#7C6CFF] text-white" : "text-[#A9B7C9] hover:text-white"
              }`}
            >
              Command Centre
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("companion")}
              className={`px-3 py-1.5 rounded-md font-medium ${
                activeTab === "companion" || activeTab === "memory"
                  ? "bg-[#7C6CFF] text-white"
                  : "text-[#A9B7C9] hover:text-white"
              }`}
            >
              Labs
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("analytics")}
              className={`px-3 py-1.5 rounded-md font-medium ${
                activeTab === "analytics" ? "bg-[#7C6CFF] text-white" : "text-[#A9B7C9] hover:text-white"
              }`}
            >
              Analytics
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("experiments")}
              className={`px-3 py-1.5 rounded-md font-medium ${
                activeTab === "experiments" ||
                activeTab === "codesign" ||
                activeTab === "literature" ||
                activeTab === "docs"
                  ? "bg-[#7C6CFF] text-white"
                  : "text-[#A9B7C9] hover:text-white"
              }`}
            >
              Research
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("governance")}
              className={`px-3 py-1.5 rounded-md font-medium ${
                activeTab === "governance" ? "bg-[#7C6CFF] text-white" : "text-[#A9B7C9] hover:text-white"
              }`}
            >
              Governance
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          <span className="hidden sm:inline-flex px-2.5 py-1 rounded-md bg-[#12223C] border border-slate-700/80 text-[#A9B7C9]">
            {projectId ? `Project ${projectId.slice(0, 8)}` : "No Live Project"}
          </span>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0F2426] border border-emerald-500/30">
            <Activity className="w-3.5 h-3.5 text-[#35C6D8]" />
            <span className={apiReady ? "text-[#42B883] font-semibold" : "text-[#E45B67] font-semibold"}>
              {apiReady ? "API Ready" : "API Offline"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("governance")}
            className="p-1.5 rounded-md bg-[#12223C] border border-slate-700/80 text-[#A9B7C9] hover:text-white"
            aria-label="Governance notifications"
          >
            <Bell className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowLoginView(true)}
            className="px-2.5 py-1 rounded-md bg-[#162844] border border-slate-700 text-[#A9B7C9] hover:text-white"
          >
            Sign In Screen
          </button>
          <span className="w-7 h-7 rounded-full bg-[#3B82F6] text-white font-bold flex items-center justify-center text-[11px]">
            DR
          </span>
        </div>
      </header>

      <div className="px-4 lg:px-6 py-2.5 bg-[#0B1526] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#A9B7C9]">
          <span className="w-2 h-2 rounded-full bg-[#42B883]" />
          <span>{status}</span>
        </div>
        <button
          type="button"
          onClick={bootstrapLiveStudy}
          className="px-3.5 py-1.5 rounded-lg bg-[#7C6CFF] text-white font-semibold flex items-center gap-1.5 hover:opacity-95"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Bootstrap Live Study (SQLite)
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[225px_1fr]">
        <aside className="bg-[#0B1424] border-b lg:border-b-0 lg:border-r border-slate-800/80 p-3 flex flex-col justify-between text-xs">
          <div className="space-y-1">
            {SIDEBAR_ITEMS.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left font-medium transition ${
                    active
                      ? "bg-[#1A2B4C] text-white border-l-2 border-[#7C6CFF] font-semibold"
                      : "text-[#9FB0C7] hover:bg-[#111F36] hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 text-[#79C0FF]" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden lg:block pt-4 mt-4 pb-8 border-t border-slate-800/80 space-y-2.5">
            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-[#101D34] border border-slate-800/80">
              <span className="w-8 h-8 rounded-full bg-[#2563EB] text-white font-bold flex items-center justify-center shrink-0">
                DR
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-white truncate">Deepak Reddy</p>
                <p className="text-[11px] text-[#79C0FF]">Researcher • Live</p>
              </div>
            </div>
            <div className="text-[11px] text-[#8E9EB5] space-y-0.5">
              <div className="flex items-center gap-1.5 text-[#42B883]">
                <span className="w-2 h-2 rounded-full bg-[#42B883]" />
                <span>All systems operational</span>
              </div>
              <div>CCAI • Safer Digital Futures</div>
            </div>
          </div>
        </aside>

        <main className="p-4 lg:p-6 space-y-5 text-xs">
          {activeTab === "command" && (
            <>
              <div className="rounded-2xl bg-gradient-to-r from-[#102242] via-[#13264A] to-[#1D1B4B] border border-blue-500/25 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-xl sm:text-2xl font-bold">Welcome to AEGIS</h1>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#7C6CFF]/25 border border-[#7C6CFF]/50 text-[#C4B5FD] text-[11px] font-semibold">
                      Safer Digital Futures. Together.
                    </span>
                  </div>
                  <p className="text-[#B8C7DC]">
                    Citizen-Centred AI Research &amp; Evaluation Platform • Research overview and live SQLite controls
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0B1526]/90 border border-slate-700 text-[#A9B7C9]">
                  <Calendar className="w-3.5 h-3.5 text-[#79C0FF]" />
                  <span>Thu, 10 Dec 2026</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4">
                  <div className="flex items-center justify-between text-[#A9B7C9]">
                    <span>Participants</span>
                    <Users className="w-4 h-4 text-[#79C0FF]" />
                  </div>
                  <p className="text-2xl font-bold mt-2">248</p>
                  <p className="text-[#A9B7C9] mt-1">(enrolled)</p>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4">
                  <div className="flex items-center justify-between text-[#A9B7C9]">
                    <span>Study Progress</span>
                    <Activity className="w-4 h-4 text-[#35C6D8]" />
                  </div>
                  <p className="text-2xl font-bold mt-2">68%</p>
                  <p className="text-[#42B883] mt-1">● On track</p>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4">
                  <div className="flex items-center justify-between text-[#A9B7C9]">
                    <span>Comprehension</span>
                    <CheckCircle2 className="w-4 h-4 text-[#42B883]" />
                  </div>
                  <p className="text-2xl font-bold mt-2">92%</p>
                  <p className="text-[#42B883] mt-1">↑ +6% vs baseline</p>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4">
                  <div className="flex items-center justify-between text-[#A9B7C9]">
                    <span>Task Success</span>
                    <Clock className="w-4 h-4 text-[#C084FC]" />
                  </div>
                  <p className="text-2xl font-bold mt-2">87%</p>
                  <p className="text-[#42B883] mt-1">↑ +5% vs baseline</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold text-sm">Research Trends (Week 1 – Week 4)</h2>
                    <div className="flex items-center gap-4 text-[11px]">
                      <span className="text-[#38BDF8]">● Control</span>
                      <span className="text-[#A855F7]">● Integrated</span>
                    </div>
                  </div>
                  <svg viewBox="0 0 460 150" className="w-full h-40 bg-[#0A1324] rounded-lg p-3 border border-slate-800">
                    <line x1="40" y1="20" x2="435" y2="20" stroke="#1E293B" strokeDasharray="3 3" />
                    <line x1="40" y1="55" x2="435" y2="55" stroke="#1E293B" strokeDasharray="3 3" />
                    <line x1="40" y1="90" x2="435" y2="90" stroke="#1E293B" strokeDasharray="3 3" />
                    <line x1="40" y1="120" x2="435" y2="120" stroke="#1E293B" />
                    <text x="6" y="24" fill="#8E9EB5" fontSize="9">100%</text>
                    <text x="6" y="59" fill="#8E9EB5" fontSize="9">75%</text>
                    <text x="6" y="94" fill="#8E9EB5" fontSize="9">50%</text>
                    <text x="10" y="123" fill="#8E9EB5" fontSize="9">0%</text>
                    <polyline
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="2.5"
                      points="75,78 185,62 295,52 405,36"
                    />
                    <polyline
                      fill="none"
                      stroke="#A855F7"
                      strokeWidth="2.5"
                      points="75,96 185,74 295,64 405,24"
                    />
                    <circle cx="75" cy="78" r="3.5" fill="#38BDF8" />
                    <circle cx="185" cy="62" r="3.5" fill="#38BDF8" />
                    <circle cx="295" cy="52" r="3.5" fill="#38BDF8" />
                    <circle cx="405" cy="36" r="3.5" fill="#38BDF8" />
                    <circle cx="75" cy="96" r="3.5" fill="#A855F7" />
                    <circle cx="185" cy="74" r="3.5" fill="#A855F7" />
                    <circle cx="295" cy="64" r="3.5" fill="#A855F7" />
                    <circle cx="405" cy="24" r="3.5" fill="#A855F7" />
                    <text x="62" y="136" fill="#A9B7C9" fontSize="9">Week 1</text>
                    <text x="172" y="136" fill="#A9B7C9" fontSize="9">Week 2</text>
                    <text x="282" y="136" fill="#A9B7C9" fontSize="9">Week 3</text>
                    <text x="392" y="136" fill="#A9B7C9" fontSize="9">Week 4</text>
                  </svg>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-sm">Recent Activity</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("analytics")}
                      className="text-[#79C0FF] hover:underline"
                    >
                      View All →
                    </button>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#42B883]">✓ New session completed – 2m ago</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#C084FC]">● Memory corrected – 5m ago</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#38BDF8]">✓ Challenge response – 8m ago</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#35C6D8]">✓ Report generated – 10m ago</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-semibold text-sm">How AEGIS Works (1 → 5) &amp; Research Pipeline</h2>
                    <p className="text-[#A9B7C9]">Input (Participant &amp; Study Settings) → Process (Labs &amp; Governance) → Output (Verified Analytics &amp; Exports)</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#162844] text-[#79C0FF] font-semibold">
                    MIT Open Research Build
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {[
                    { step: "1", title: "Login & Consent", desc: "Pseudonym & role auth" },
                    { step: "2", title: "Participate", desc: "Scenario dialogue tasks" },
                    { step: "3", title: "Use Controls", desc: "Challenge, memory, pause" },
                    { step: "4", title: "Get Results", desc: "Rubric & task metrics" },
                    { step: "5", title: "Safer Digital AI", desc: "Audited evidence export" },
                  ].map((s) => (
                    <div key={s.step} className="p-3 rounded-xl bg-[#0A1324] border border-slate-800 space-y-1">
                      <span className="inline-block px-2 py-0.5 rounded bg-[#7C6CFF]/25 text-[#C4B5FD] font-bold text-[11px]">
                        Step {s.step}
                      </span>
                      <p className="font-semibold text-white">{s.title}</p>
                      <p className="text-[#A9B7C9] text-[11px]">{s.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-sm">Live SQLite Study &amp; Consent ({pseudonym})</h2>
                    <span className="text-[#35C6D8] font-bold">{consentGranted ? "GRANTED" : "PENDING"}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[#A9B7C9] mb-1">Study Name</label>
                      <input
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[#A9B7C9] mb-1">Pseudonym Code</label>
                      <input
                        value={pseudonym}
                        onChange={(e) => setPseudonym(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                      />
                    </div>
                  </div>
                  <p className="text-[#A9B7C9] font-mono break-all">
                    Project: {projectId || "Not created yet"} • Session ({sessionState}): {sessionId || "None"}
                  </p>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Session Transition &amp; Boundary Evaluation</h2>
                  <div className="flex flex-wrap sm:flex-nowrap gap-2">
                    <select
                      value={transitionAction}
                      onChange={(e) => setTransitionAction(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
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
                      className="flex-1 px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => runTransition(transitionAction)}
                      className="px-4 py-2 rounded-lg bg-[#35C6D8] text-[#070E1A] font-bold"
                    >
                      Run Action
                    </button>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-slate-800">
                    <input
                      value={candidateText}
                      onChange={(e) => setCandidateText(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={evaluateBoundary}
                      className="px-4 py-2 rounded-lg bg-[#162844] border border-slate-700 hover:border-[#42B883] font-semibold"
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
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold">AI Companion Laboratory</h1>
                  <p className="text-[#A9B7C9]">Run scripted conversations and evaluate user responses</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTranscript((prev) => [
                      ...prev,
                      { role: "companion", text: "Scripted simulation step executed: boundary check & tone control active." },
                    ]);
                    setSessionStep((s) => Math.min(4, s + 1));
                    setStatus("Scripted simulation step appended");
                  }}
                  className="px-4 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold"
                >
                  ▶ Scripted Simulation
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="space-y-3 max-h-80 overflow-y-auto p-3 rounded-xl bg-[#0A1324] border border-slate-800">
                    {transcript.map((m, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl max-w-[85%] ${
                          m.role === "user"
                            ? "ml-auto bg-[#2563EB] text-white"
                            : "bg-[#15243E] border border-slate-700/70"
                        }`}
                      >
                        <p className="text-[11px] uppercase tracking-wider opacity-75 mb-0.5">{m.role}</p>
                        <p>{m.text}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => runTransition("challenge", "Challenged companion response")}
                      className="py-2 px-3 rounded-lg bg-[#7C6CFF] text-white font-semibold"
                    >
                      🛡 Challenge
                    </button>
                    <button
                      type="button"
                      onClick={() => runTransition("consent", "Corrected response framing")}
                      className="py-2 px-3 rounded-lg bg-[#2563EB] text-white font-semibold"
                    >
                      ✓ Correct
                    </button>
                    <button
                      type="button"
                      onClick={() => runTransition("redirect", "Redirected conversation")}
                      className="py-2 px-3 rounded-lg bg-[#F59E0B] text-[#070E1A] font-bold"
                    >
                      ➔ Redirect
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => runTransition("pause", "Paused session")}
                      className="py-2 px-3 rounded-lg bg-[#162844] border border-slate-700 font-semibold"
                    >
                      ❚❚ Pause
                    </button>
                    <button
                      type="button"
                      onClick={() => runTransition("complete", "Ended session")}
                      className="py-2 px-3 rounded-lg bg-[#DC2626] text-white font-semibold"
                    >
                      ■ End
                    </button>
                  </div>

                  <form onSubmit={handleSendTurn} className="flex gap-2 pt-1">
                    <input
                      value={userTurnInput}
                      onChange={(e) => setUserTurnInput(e.target.value)}
                      placeholder="Type a participant message to test..."
                      className="flex-1 px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#35C6D8] text-[#070E1A] font-bold"
                    >
                      Send
                    </button>
                  </form>
                </div>

                <div className="space-y-4">
                  <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                    <h2 className="font-semibold text-sm">Scenario Context</h2>
                    <p className="text-[#A9B7C9]">
                      <span className="text-white font-medium">Scenario:</span> Emotional Support
                    </p>
                    <p className="text-[#A9B7C9]">
                      <span className="text-white font-medium">Difficulty:</span> Medium
                    </p>
                    <p className="text-[#A9B7C9]">
                      <span className="text-white font-medium">Task:</span> Manage the AI response appropriately.
                    </p>
                    <p className="text-[#79C0FF] font-mono pt-1">Live State: {sessionState}</p>
                  </div>

                  <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-semibold text-sm">Session Progress</h2>
                      <span className="text-[#A9B7C9]">{sessionStep} / 4</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#0A1324] overflow-hidden">
                      <div
                        className="h-full bg-[#3B82F6] transition-all"
                        style={{ width: `${(sessionStep / 4) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "memory" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold">Memory &amp; Control Lab</h1>
                  <p className="text-[#A9B7C9]">Inspect, correct and manage AI memory</p>
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-[#0E2924] border border-emerald-500/30 text-[#42B883] font-semibold">
                  ● Simulation Mode
                </span>
              </div>

              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-semibold text-sm">How AEGIS Works (1 → 5) &amp; Research Pipeline</h2>
                    <p className="text-[#A9B7C9]">Input (Participant &amp; Study Settings) → Process (Labs &amp; Governance) → Output (Verified Analytics &amp; Exports)</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#162844] text-[#79C0FF] font-semibold">
                    MIT Open Research Build
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {[
                    { step: "1", title: "Login & Consent", desc: "Pseudonym & role auth" },
                    { step: "2", title: "Participate", desc: "Scenario dialogue tasks" },
                    { step: "3", title: "Use Controls", desc: "Challenge, memory, pause" },
                    { step: "4", title: "Get Results", desc: "Rubric & task metrics" },
                    { step: "5", title: "Safer Digital AI", desc: "Audited evidence export" },
                  ].map((s) => (
                    <div key={s.step} className="p-3 rounded-xl bg-[#0A1324] border border-slate-800 space-y-1">
                      <span className="inline-block px-2 py-0.5 rounded bg-[#7C6CFF]/25 text-[#C4B5FD] font-bold text-[11px]">
                        Step {s.step}
                      </span>
                      <p className="font-semibold text-white">{s.title}</p>
                      <p className="text-[#A9B7C9] text-[11px]">{s.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Current Memory (View Only)</h2>
                  <div className="p-3.5 rounded-xl bg-[#0A1324] border border-slate-800 text-[#D8E2F0]">
                    {memoryContent}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      value={memoryCategory}
                      onChange={(e) => setMemoryCategory(e.target.value)}
                      placeholder="Category"
                      className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={createSessionMemory}
                      className="px-4 py-2 rounded-lg bg-[#35C6D8] text-[#070E1A] font-bold"
                    >
                      Persist to SQLite (/memories)
                    </button>
                  </div>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Correction Workflow</h2>
                  <textarea
                    value={memoryPatchContent}
                    onChange={(e) => setMemoryPatchContent(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                  <input
                    value={memoryId}
                    onChange={(e) => setMemoryId(e.target.value)}
                    placeholder="Memory ID (auto-filled after Create Session Memory)"
                    className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700 font-mono"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setMemoryPreview(memoryPatchContent.trim())}
                      className="px-4 py-2 rounded-lg bg-[#162844] border border-slate-700 font-semibold"
                    >
                      Preview Changes
                    </button>
                    <button
                      type="button"
                      onClick={patchMemoryRecord}
                      className="px-4 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold"
                    >
                      Apply Correction
                    </button>
                  </div>
                  {memoryPreview && (
                    <p className="text-[#35C6D8] bg-[#0A1324] p-2.5 rounded-lg border border-cyan-500/30">
                      Preview: {memoryPreview}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <h2 className="font-semibold text-sm">Memory Timeline</h2>
                  {memoryTimeline.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-[#A9B7C9]">
                      <span className="w-2 h-2 rounded-full bg-[#35C6D8]" />
                      <span className="font-mono text-white">{item.stamp}</span>
                      <span>{item.label}</span>
                    </div>
                  ))}
                  <p className="text-[#A9B7C9] pt-1 break-all">
                    API response: <span className="text-white font-mono">{memoryResult}</span>
                  </p>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-[#7C6CFF]" /> Simulation Notice &amp; Protocol Guard
                  </h2>
                  <p className="p-3 rounded-lg bg-[#0D213B] border border-blue-500/30 text-[#B8D4F8]">
                    Note: Changes affect this simulation only and do not delete provider-held data.
                  </p>
                  <div className="flex gap-2">
                    <input
                      value={protocolId}
                      onChange={(e) => setProtocolId(e.target.value)}
                      className="w-36 px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700 font-mono"
                    />
                    <input
                      value={protocolPatchNote}
                      onChange={(e) => setProtocolPatchNote(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={patchProtocolImmutability}
                      className="px-3 py-2 rounded-lg bg-[#162844] border border-slate-700 font-semibold"
                    >
                      Test Protocol Patch
                    </button>
                  </div>
                  <p className="text-[#A9B7C9] break-all">
                    Protocol check: <span className="text-white font-mono">{protocolResult}</span>
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "experiments" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold">Experiment Studio</h1>
                  <p className="text-[#A9B7C9]">Design and run comparative studies</p>
                </div>
                <button
                  type="button"
                  onClick={bootstrapLiveStudy}
                  className="px-4 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> New Study
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-4">
                  <h2 className="font-semibold text-sm">Study Configuration</h2>
                  <div>
                    <label className="block text-[#A9B7C9] mb-1">Protocol Version</label>
                    <select
                      value={protocolVersionId}
                      onChange={(e) => setProtocolVersionId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    >
                      <option value="v1.0 - Integrated Controls">v1.0 - Integrated Controls</option>
                      <option value="pv-1.0">pv-1.0</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <span className="block text-[#A9B7C9]">Conditions</span>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={conventionalChecked}
                        onChange={(e) => {
                          setConventionalChecked(e.target.checked);
                          if (e.target.checked && !integratedChecked) setConditionLabel("Conventional Interface");
                        }}
                      />
                      <span>Conventional Interface</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={integratedChecked}
                        onChange={(e) => {
                          setIntegratedChecked(e.target.checked);
                          if (e.target.checked) setConditionLabel("Integrated Controls");
                        }}
                      />
                      <span>Integrated Controls</span>
                    </label>
                  </div>
                  <div>
                    <label className="block text-[#A9B7C9] mb-1">Task Set</label>
                    <select
                      value={taskSet}
                      onChange={(e) => setTaskSet(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    >
                      <option value="Understanding & Control">Understanding &amp; Control</option>
                      <option value="Memory Correction & Safety">Memory Correction &amp; Safety</option>
                    </select>
                  </div>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-4">
                  <h2 className="font-semibold text-sm">Study Lifecycle</h2>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5 text-[#42B883]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Design Complete</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-[#42B883]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Review Approved</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[#7C6CFF] font-semibold">
                        <span>Running...</span>
                        <span>72%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#0A1324] overflow-hidden">
                        <div className="h-full w-[72%] bg-[#7C6CFF]" />
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 text-[#A9B7C9]">
                      <Clock className="w-4 h-4" />
                      <span>Analysis Pending</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Record Live Task Score (/task-scores)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    value={taskCode}
                    onChange={(e) => setTaskCode(e.target.value)}
                    placeholder="Task code"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                  <input
                    value={scoreValue}
                    onChange={(e) => setScoreValue(e.target.value)}
                    placeholder="Score (0.92)"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                  <input
                    value={completionStatus}
                    onChange={(e) => setCompletionStatus(e.target.value)}
                    placeholder="COMPLETED"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={submitTaskScore}
                    className="px-4 py-2 rounded-lg bg-[#42B883] text-[#070E1A] font-bold"
                  >
                    Record Task Score
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <input
                    value={issueRecognition}
                    onChange={(e) => setIssueRecognition(e.target.value)}
                    placeholder="Issue recognition (0-5)"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                  <input
                    value={actionChoice}
                    onChange={(e) => setActionChoice(e.target.value)}
                    placeholder="Action choice (0-5)"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                  <input
                    value={consequenceExplanation}
                    onChange={(e) => setConsequenceExplanation(e.target.value)}
                    placeholder="Consequence (0-5)"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                  <input
                    value={totalScoreRubric}
                    onChange={(e) => setTotalScoreRubric(e.target.value)}
                    placeholder="Total score (e.g. 12)"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                </div>
                <input
                  value={scoreNotes}
                  onChange={(e) => setScoreNotes(e.target.value)}
                  placeholder="Notes"
                  className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                />
                <p className="text-[#A9B7C9] break-all">
                  Score response: <span className="text-white font-mono">{scoreResult}</span>
                </p>
              </div>
            </div>
          )}

          {activeTab === "analytics" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold">Research Analytics</h1>
                  <p className="text-[#A9B7C9]">View study results and insights</p>
                </div>
                <select
                  value={analyticsRange}
                  onChange={(e) => setAnalyticsRange(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#101D34] border border-slate-700"
                >
                  <option value="Last 30 Days">Last 30 Days</option>
                  <option value="Last 7 Days">Last 7 Days</option>
                  <option value="Full Pilot">Full Pilot</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  { label: "Comprehension", val: "92%", delta: "↑ +6%", stroke: "#38BDF8" },
                  { label: "Task Success", val: "87%", delta: "↑ +5%", stroke: "#42B883" },
                  { label: "Control Use", val: "76%", delta: "↑ +4%", stroke: "#A855F7" },
                  { label: "Usability", val: "90%", delta: "↑ +3%", stroke: "#35C6D8" },
                ].map((m) => (
                  <div key={m.label} className="bg-[#101D34] border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <p className="text-[#A9B7C9]">{m.label}</p>
                      <p className="text-2xl font-bold mt-1">{m.val}</p>
                      <p className="text-[#42B883] mt-1">{m.delta}</p>
                    </div>
                    <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="14" fill="none" stroke="#1E293B" strokeWidth="4" />
                      <circle
                        cx="18"
                        cy="18"
                        r="14"
                        fill="none"
                        stroke={m.stroke}
                        strokeWidth="4"
                        strokeDasharray="88"
                        strokeDashoffset="14"
                      />
                    </svg>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.7fr_1fr] gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold text-sm">Performance Trend ({analyticsRange})</h2>
                    <div className="flex items-center gap-4 text-[11px]">
                      <span className="text-[#38BDF8]">● Comprehension</span>
                      <span className="text-[#A855F7]">● Task Success</span>
                    </div>
                  </div>
                  <svg viewBox="0 0 420 130" className="w-full h-36 bg-[#0A1324] rounded-lg p-2 border border-slate-800">
                    <line x1="30" y1="20" x2="400" y2="20" stroke="#1E293B" strokeDasharray="3 3" />
                    <line x1="30" y1="60" x2="400" y2="60" stroke="#1E293B" strokeDasharray="3 3" />
                    <line x1="30" y1="100" x2="400" y2="100" stroke="#1E293B" strokeDasharray="3 3" />
                    <polyline
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="2.5"
                      points="40,78 130,68 220,54 310,42 390,30"
                    />
                    <polyline
                      fill="none"
                      stroke="#A855F7"
                      strokeWidth="2.5"
                      points="40,86 130,76 220,66 310,56 390,46"
                    />
                  </svg>
                  <button
                    type="button"
                    onClick={loadAnalyticsSummary}
                    className="px-4 py-2 rounded-lg bg-[#35C6D8] text-[#070E1A] font-bold"
                  >
                    Load SQLite Analytics Summary
                  </button>
                  <p className="text-[#A9B7C9] break-all">
                    Summary: <span className="text-white font-mono">{analyticsResult}</span>
                  </p>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h2 className="font-semibold text-sm flex items-center gap-1.5">
                      <Download className="w-4 h-4 text-[#7C6CFF]" /> Export Reports
                    </h2>
                    <p className="text-[#A9B7C9]">
                      Generate reproducible study exports with manifest &amp; checksum verification.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <select
                      value={exportFormat}
                      onChange={(e) => setExportFormat(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    >
                      <option value="json">json</option>
                      <option value="csv">csv</option>
                      <option value="jsonl">jsonl</option>
                    </select>
                    <button
                      type="button"
                      onClick={triggerExport}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#1D4ED8] text-white font-semibold flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" /> Export Reports
                    </button>
                  </div>
                  <p className="text-[#A9B7C9] break-all">
                    Export: <span className="text-white font-mono">{exportResult}</span>
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "codesign" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold">Citizen Co-Design Studio</h1>
                  <p className="text-[#A9B7C9]">Share ideas and help shape AEGIS</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!newProposalTitle.trim()) {
                      setNewProposalTitle("Clearer memory rollback explanation");
                      setNewProposalRationale("Shows exact before/after memory state before saving.");
                    }
                  }}
                  className="px-4 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> New Proposal
                </button>
              </div>

              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-semibold text-sm">How AEGIS Works (1 → 5) &amp; Research Pipeline</h2>
                    <p className="text-[#A9B7C9]">Input (Participant &amp; Study Settings) → Process (Labs &amp; Governance) → Output (Verified Analytics &amp; Exports)</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#162844] text-[#79C0FF] font-semibold">
                    MIT Open Research Build
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {[
                    { step: "1", title: "Login & Consent", desc: "Pseudonym & role auth" },
                    { step: "2", title: "Participate", desc: "Scenario dialogue tasks" },
                    { step: "3", title: "Use Controls", desc: "Challenge, memory, pause" },
                    { step: "4", title: "Get Results", desc: "Rubric & task metrics" },
                    { step: "5", title: "Safer Digital AI", desc: "Audited evidence export" },
                  ].map((s) => (
                    <div key={s.step} className="p-3 rounded-xl bg-[#0A1324] border border-slate-800 space-y-1">
                      <span className="inline-block px-2 py-0.5 rounded bg-[#7C6CFF]/25 text-[#C4B5FD] font-bold text-[11px]">
                        Step {s.step}
                      </span>
                      <p className="font-semibold text-white">{s.title}</p>
                      <p className="text-[#A9B7C9] text-[11px]">{s.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Recent Proposals</h2>
                  <div className="space-y-2.5">
                    {proposals.map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedProposalIdx(idx)}
                        className={`w-full text-left p-3.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                          selectedProposalIdx === idx
                            ? "bg-[#162844] border-[#7C6CFF]"
                            : "bg-[#0A1324] border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-sm">{p.title}</p>
                          <p className="text-[#A9B7C9] mt-0.5">Submitted by: Citizen Panel</p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                            p.status === "Accepted"
                              ? "bg-emerald-500/20 text-[#42B883]"
                              : p.status === "Revised"
                              ? "bg-blue-500/20 text-[#79C0FF]"
                              : "bg-rose-500/20 text-[#F87171]"
                          }`}
                        >
                          {p.status}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                    <h2 className="font-semibold text-sm">Proposal Details</h2>
                    <p className="font-bold text-base">{activeProposal.title}</p>
                    <p className="text-[#A9B7C9] leading-relaxed">{activeProposal.rationale}</p>
                    <p className="text-[#A9B7C9]">
                      Status:{" "}
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-[#42B883] font-semibold">
                        {activeProposal.status}
                      </span>
                    </p>
                  </div>

                  <form onSubmit={handleAddProposal} className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                    <h3 className="font-semibold text-sm">Submit New Proposal</h3>
                    <input
                      value={newProposalTitle}
                      onChange={(e) => setNewProposalTitle(e.target.value)}
                      placeholder="Proposal title"
                      className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                    <input
                      value={newProposalRationale}
                      onChange={(e) => setNewProposalRationale(e.target.value)}
                      placeholder="Rationale / citizen feedback"
                      className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold"
                    >
                      Save Proposal
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {activeTab === "literature" && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold">Literature &amp; Evidence Hub</h1>
                <p className="text-[#A9B7C9]">Find and explore research evidence</p>
              </div>

              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#A9B7C9] absolute left-3 top-2.5" />
                    <input
                      value={literatureQuery}
                      onChange={(e) => setLiteratureQuery(e.target.value)}
                      placeholder="Search by keyword, author or topic..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setStatus(`Filtered literature for "${literatureQuery || "all"}"`)}
                    className="px-5 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold"
                  >
                    Search
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { key: "All" as const, text: "All (124)" },
                    { key: "Key Papers" as const, text: "Key Papers (42)" },
                    { key: "Reviews" as const, text: "Reviews (38)" },
                    { key: "Reports" as const, text: "Reports (44)" },
                  ].map((pill) => (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => setLiteratureFilter(pill.key)}
                      className={`px-3 py-1.5 rounded-lg font-medium ${
                        literatureFilter === pill.key
                          ? "bg-[#1D4ED8] text-white"
                          : "bg-[#0A1324] border border-slate-700 text-[#A9B7C9]"
                      }`}
                    >
                      {pill.text}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredLiterature.map((doc, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-[#0A1324] border border-slate-800 flex items-center justify-between gap-3">
                      <div className="space-y-2">
                        <p className="font-bold text-sm">{doc.title}</p>
                        <p className="text-[#A9B7C9]">{doc.meta}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {doc.tags.map((tag) => (
                            <span key={tag} className="px-2.5 py-0.5 rounded-md bg-[#162844] text-[#79C0FF]">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStatus(`Opened metadata record: ${doc.title}`)}
                        className="px-3.5 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold shrink-0"
                      >
                        View Details →
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "docs" && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold">Research &amp; Technical Documentation</h1>
                <p className="text-[#A9B7C9]">Protocol specifications, architecture notes, and evaluation guardrails</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(["protocol", "architecture", "ethics"] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDocSection(sec)}
                    className={`px-3.5 py-2 rounded-lg font-semibold capitalize ${
                      docSection === sec ? "bg-[#7C6CFF] text-white" : "bg-[#101D34] border border-slate-800 text-[#A9B7C9]"
                    }`}
                  >
                    {sec}
                  </button>
                ))}
              </div>
              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                {docSection === "protocol" && (
                  <>
                    <h2 className="font-semibold text-sm">AEGIS Evaluation Protocol v1.0</h2>
                    <p className="text-[#A9B7C9]">
                      Covers participant consent gating, session state transitions, boundary evaluations, and deterministic task scoring.
                    </p>
                  </>
                )}
                {docSection === "architecture" && (
                  <>
                    <h2 className="font-semibold text-sm">System Architecture &amp; Persistence</h2>
                    <p className="text-[#A9B7C9]">
                      FastAPI backend with SQLite persistence and Next.js workbench using X-Actor-Id and X-Actor-Role headers.
                    </p>
                  </>
                )}
                {docSection === "ethics" && (
                  <>
                    <h2 className="font-semibold text-sm">Ethics, Privacy &amp; Reproducibility</h2>
                    <p className="text-[#A9B7C9]">
                      Pseudonymized participant tracking, immutable protocol records, and exportable audit/manifest reports.
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

          {activeTab === "governance" && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold">Security &amp; Governance Centre</h1>
                <p className="text-[#A9B7C9]">Manage access, ethics and reproducibility</p>
              </div>

              <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
                {[
                  { id: "access" as const, label: "Access & Permissions", icon: KeyRound },
                  { id: "consent" as const, label: "Consent", icon: UserCheck },
                  { id: "audit" as const, label: "Audit Trail", icon: History },
                  { id: "repro" as const, label: "Reproducibility", icon: FileText },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setGovTab(id)}
                    className={`px-3.5 py-2 rounded-lg font-medium flex items-center gap-1.5 ${
                      govTab === id
                        ? "bg-[#7C6CFF] text-white"
                        : "bg-[#101D34] border border-slate-800 text-[#A9B7C9]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  {govTab === "access" && (
                    <>
                      <h2 className="font-semibold text-sm">User Roles</h2>
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between p-3 rounded-lg bg-[#0A1324] border border-slate-800">
                          <span className="font-medium">Researcher</span>
                          <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-[#42B883] font-semibold">
                            Read/Write
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-lg bg-[#0A1324] border border-slate-800">
                          <span className="font-medium">Reviewer</span>
                          <span className="px-2.5 py-1 rounded bg-blue-500/20 text-[#79C0FF] font-semibold">
                            Read Only
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-lg bg-[#0A1324] border border-slate-800">
                          <span className="font-medium">Administrator</span>
                          <span className="px-2.5 py-1 rounded bg-amber-500/20 text-[#FBBF24] font-semibold">
                            Full Access
                          </span>
                        </div>
                      </div>
                    </>
                  )}

                  {govTab === "consent" && (
                    <>
                      <h2 className="font-semibold text-sm flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-[#42B883]" /> Consent &amp; Identity Separation
                      </h2>
                      <p className="text-[#A9B7C9]">
                        Pseudonym <span className="text-white font-mono">{pseudonym}</span> consent state:{" "}
                        <span className="text-[#35C6D8] font-bold">{consentGranted ? "GRANTED" : "PENDING"}</span>.
                      </p>
                      <p className="text-[#A9B7C9]">
                        Headers enforced on requests: <span className="font-mono text-white">X-Actor-Id: res-01</span>,{" "}
                        <span className="font-mono text-white">X-Actor-Role: researcher</span>.
                      </p>
                    </>
                  )}

                  {govTab === "audit" && (
                    <>
                      <h2 className="font-semibold text-sm">Audit Trail</h2>
                      <p className="text-[#A9B7C9]">Latest status: <span className="text-white">{status}</span></p>
                      <p className="text-[#A9B7C9]">Session state: <span className="font-mono text-white">{sessionState}</span></p>
                    </>
                  )}

                  {govTab === "repro" && (
                    <>
                      <h2 className="font-semibold text-sm flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-[#FBBF24]" /> Reproducibility &amp; Audit Guardrails
                      </h2>
                      <p className="text-[#A9B7C9]">
                        Deterministic task scoring remains separated from live exploratory runs.
                      </p>
                      <p className="text-[#A9B7C9]">
                        Export bundles include manifest metadata and SHA-256 verification.
                      </p>
                    </>
                  )}
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <h2 className="font-semibold text-sm">Project Information</h2>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                      <span className="text-[#A9B7C9]">Protocol Version</span>
                      <span className="font-semibold">v1.0</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                      <span className="text-[#A9B7C9]">Software Version</span>
                      <span className="font-semibold">1.0.0</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-[#A9B7C9]">Data Retention</span>
                      <span className="font-semibold">5 years</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={triggerExport}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#162844] border border-slate-700 hover:border-[#7C6CFF] font-semibold flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4 text-[#79C0FF]" /> Export Manifest
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}