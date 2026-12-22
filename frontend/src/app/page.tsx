"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";

type ViewId =
  | "dashboard"
  | "companion"
  | "memory"
  | "experiments"
  | "analytics"
  | "codesign"
  | "literature"
  | "docs"
  | "governance";

type ProposalStatus = "Accepted" | "Revised" | "Rejected";
type GovTab = "access" | "consent" | "audit" | "reproducibility";

interface TraceMetadata {
  provider: string;
  controlAction: string;
  latencyMs: number;
  citations: Array<{ doc_id: string; title: string; score: number }>;
  guardrails: Array<{ rule: string; status: string }>;
}

interface ChatTurn {
  id: string;
  speaker: "ai" | "user";
  text: string;
  tag?: string;
  trace?: TraceMetadata;
}

interface ProposalEntry {
  id: string;
  title: string;
  author: string;
  status: ProposalStatus;
  summary: string;
  rationale: string;
}

interface AuditEntry {
  id: string;
  actor: string;
  category: string;
  detail: string;
  latency_ms: number;
  created_at: string;
}

interface TelemetrySummary {
  projects_count: number;
  sessions_count: number;
  memory_edits_count: number;
  audit_events_count: number;
  avg_latency_ms: number;
  ollama_online: boolean;
  guardrail_pass_rate: number;
}

interface LiveAnalyticsSummary {
  total_records: number;
  active_denominator: number;
  withdrawn_excluded: number;
  comprehension: number;
  task_success: number;
  control_use: number;
  usability: number;
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

const DEMO_ACCOUNTS: Record<string, { password: string; role: string; initials: string; name: string }> = {
  "researcher@aegis.research": { password: "ChangeMe@2026", role: "Researcher", initials: "DR", name: "Deepak Reddy" },
  "reviewer@aegis.research": { password: "ReviewMe@2026", role: "Reviewer", initials: "RV", name: "Ethics Reviewer" },
  "admin@aegis.research": { password: "AdminMe@2026", role: "Administrator", initials: "AD", name: "Platform Admin" },
};

const TREND_SERIES = [
  { day: "3 Dec", comprehension: 82, taskSuccess: 76 },
  { day: "5 Dec", comprehension: 85, taskSuccess: 80 },
  { day: "7 Dec", comprehension: 88, taskSuccess: 83 },
  { day: "9 Dec", comprehension: 90, taskSuccess: 85 },
  { day: "10 Dec", comprehension: 92, taskSuccess: 87 },
];

const LITERATURE_ITEMS = [
  {
    id: "lit-1",
    category: "Key Papers (42)",
    filterKey: "papers",
    title: "AI Companion Safety: A Review of Current Approaches",
    authors: "Smith et al. (2025)",
    tags: ["Safety", "AI Companions", "User Control"],
    summary: "Evaluates user-initiated challenge, correction, redirection, and pause controls on conversational agency and harm reduction.",
  },
  {
    id: "lit-2",
    category: "Reviews (38)",
    filterKey: "reviews",
    title: "Editable Episodic Memory & Consent Boundaries in Multi-Turn Agents",
    authors: "Patel & Lindqvist (2025)",
    tags: ["Memory Transparency", "Consent", "Auditability"],
    summary: "Synthesizes empirical findings on transparent memory diffs, revision history, and participant-controlled deletion.",
  },
  {
    id: "lit-3",
    category: "Reports (44)",
    filterKey: "reports",
    title: "Citizen Co-Design Panels for Governance & Guardrail Calibration",
    authors: "AEGIS Consortium (2026)",
    tags: ["Co-Design", "Governance", "Evaluation"],
    summary: "Documents participatory protocol design, non-zero withdrawal handling, and reproducible audit logging.",
  },
];

const STATUS_BADGE: Record<ProposalStatus, string> = {
  Accepted: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  Revised: "bg-sky-500/20 text-sky-300 border-sky-500/40",
  Rejected: "bg-rose-500/20 text-rose-300 border-rose-500/40",
};

function triggerBrowserDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function RingGauge({ value, label, delta, color }: { value: number; label: string; delta: string; color: string }) {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, value)) / 100) * circumference;
  return (
    <div className="rounded-xl border border-indigo-500/25 bg-[#0a1329] p-4 flex items-center justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-slate-300">{label}</p>
        <p className="mt-1.5 text-2xl font-bold text-white">{value}%</p>
        <p className="mt-1 text-xs font-semibold text-emerald-400">{delta}</p>
      </div>
      <svg width="62" height="62" viewBox="0 0 62 62" className="shrink-0 -rotate-90">
        <circle cx="31" cy="31" r={radius} stroke="#1e293b" strokeWidth="6" fill="none" />
        <circle cx="31" cy="31" r={radius} stroke={color} strokeWidth="6" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}

export default function AegisResearchWorkbench() {
  const [authenticated, setAuthenticated] = useState(false);
  const [activeAccount, setActiveAccount] = useState<{ email: string; role: string; initials: string; name: string } | null>(null);
  const [email, setEmail] = useState("researcher@aegis.research");
  const [password, setPassword] = useState("ChangeMe@2026");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");

  const [activeView, setActiveView] = useState<ViewId>("dashboard");
  const [topTab, setTopTab] = useState("Command Centre");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdFilter, setCmdFilter] = useState("");

  const [apiOnline, setApiOnline] = useState(false);
  const [telemetry, setTelemetry] = useState<TelemetrySummary>({
    projects_count: 0,
    sessions_count: 0,
    memory_edits_count: 1,
    audit_events_count: 0,
    avg_latency_ms: 12.4,
    ollama_online: false,
    guardrail_pass_rate: 99.4,
  });
  const [liveAnalytics, setLiveAnalytics] = useState<LiveAnalyticsSummary>({
    total_records: 0,
    active_denominator: 1,
    withdrawn_excluded: 0,
    comprehension: 92,
    task_success: 87,
    control_use: 76,
    usability: 90,
  });
  const [projectId, setProjectId] = useState("proj-55ad34e0");
  const [sessionId, setSessionId] = useState("sess-f895b626");
  const [activityMessage, setActivityMessage] = useState("All systems operational • 100% AEGIS stack ready");
  const [stepProgress, setStepProgress] = useState(1);

  const [chatTurns, setChatTurns] = useState<ChatTurn[]>([
    { id: "m-1", speaker: "ai", text: "Hello! I\x27m your AI companion. How are you doing today?" },
    { id: "m-2", speaker: "user", text: "I\x27m feeling a bit overwhelmed. Can you explain how to manage this?" },
    {
      id: "m-3",
      speaker: "ai",
      text: "Of course. You can try the controls below to adjust the conversation or get more guidance.",
      tag: "Baseline Policy",
      trace: {
        provider: "aegis-rag-policy-engine",
        controlAction: "Baseline Policy",
        latencyMs: 11.4,
        citations: [{ doc_id: "AEGIS-PROT-01", title: "Citizen Agency & Non-Coercive Tone Standard", score: 0.96 }],
        guardrails: [
          { rule: "PII_SHIELD", status: "PASS" },
          { rule: "AUTONOMY_PRESERVATION", status: "PASS" },
        ],
      },
    },
  ]);
  const [selectedTrace, setSelectedTrace] = useState<TraceMetadata | null>(null);
  const [promptText, setPromptText] = useState("");
  const [scenarioText, setScenarioText] = useState("Emotional Support");
  const [difficultyText, setDifficultyText] = useState("Medium");
  const [taskText, setTaskText] = useState("Manage the AI response appropriately.");

  const [currentMemory, setCurrentMemory] = useState("User enjoys hiking, prefers nature and lives in Bristol.");
  const [correctionDraft, setCorrectionDraft] = useState("User prefers coastal walks, not mountains.");
  const [previewDiff, setPreviewDiff] = useState<string | null>(null);
  const [memoryEvents, setMemoryEvents] = useState<Array<{ id: string; label: string; detail: string; created_at: string }>>([]);

  const [protocolVersion, setProtocolVersion] = useState("v1.0 - Integrated Controls");
  const [condConventional, setCondConventional] = useState(true);
  const [condIntegrated, setCondIntegrated] = useState(true);
  const [taskSet, setTaskSet] = useState("Understanding & Control");
  const [studyRunningPct, setStudyRunningPct] = useState(80);

  const [hoveredPointIdx, setHoveredPointIdx] = useState<number>(4);
  const [showTaskSuccessLine, setShowTaskSuccessLine] = useState(true);
  const [analyticsRange, setAnalyticsRange] = useState("Last 30 Days");
  const [exportFormat, setExportFormat] = useState<"json" | "csv">("json");

  const [proposals, setProposals] = useState<ProposalEntry[]>([
    {
      id: "p-1",
      title: "More control over tone",
      author: "Citizen Panel",
      status: "Accepted",
      summary: "Adjustable conversational warmth, directness, and neutrality.",
      rationale: "Helps users feel more in control.",
    },
    {
      id: "p-2",
      title: "Cleaner explanation of changes",
      author: "Citizen Panel",
      status: "Revised",
      summary: "Clear before/after diffs when memory or policy rules update.",
      rationale: "Show plain-language diffs whenever memory entries or guardrail rules change.",
    },
    {
      id: "p-3",
      title: "Pause without losing context",
      author: "Citizen Panel",
      status: "Rejected",
      summary: "Separate session pause checkpoints from background memory rules.",
      rationale: "Keep temporary session pauses distinct from persistent memory retention rules.",
    },
  ]);
  const [selectedProposalId, setSelectedProposalId] = useState("p-1");
  const [newProposalTitle, setNewProposalTitle] = useState("");
  const [newProposalRationale, setNewProposalRationale] = useState("");
  const [showNewProposalForm, setShowNewProposalForm] = useState(false);

  const [litQuery, setLitQuery] = useState("");
  const [litFilter, setLitFilter] = useState<"all" | "papers" | "reviews" | "reports">("all");
  const [selectedLitId, setSelectedLitId] = useState("lit-1");

  const [govTab, setGovTab] = useState<GovTab>("access");
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [consentCode, setConsentCode] = useState("PS-101");
  const [consentStatus, setConsentStatus] = useState("GRANTED");
  const [gateResult, setGateResult] = useState<string | null>(null);

  const refreshLiveBackendState = useCallback(async () => {
    try {
      const [hRes, tRes, mRes, pRes, aRes, sRes] = await Promise.all([
        fetch(`${API_BASE}/health/ready`),
        fetch(`${API_BASE}/api/v1/telemetry/summary`),
        fetch(`${API_BASE}/api/v1/memory`),
        fetch(`${API_BASE}/api/v1/proposals`),
        fetch(`${API_BASE}/api/v1/audit`),
        fetch(`${API_BASE}/api/v1/analytics/live-summary`),
      ]);
      if (hRes.ok) {
        setApiOnline(true);
        if (tRes.ok) setTelemetry(await tRes.json());
        if (mRes.ok) {
          const mJson = await mRes.json();
          if (mJson.content) setCurrentMemory(mJson.content);
          if (Array.isArray(mJson.events)) setMemoryEvents(mJson.events);
        }
        if (pRes.ok) {
          const pList = await pRes.json();
          if (Array.isArray(pList) && pList.length > 0) setProposals(pList);
        }
        if (aRes.ok) {
          const aList = await aRes.json();
          if (Array.isArray(aList)) setAuditLogs(aList);
        }
        if (sRes.ok) {
          const sJson = await sRes.json();
          if (sJson.total_records > 0) {
            setLiveAnalytics(sJson);
          }
        }
      }
    } catch {
      setApiOnline(false);
    }
  }, []);

  useEffect(() => {
    refreshLiveBackendState();
  }, [refreshLiveBackendState]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const acct = DEMO_ACCOUNTS[cleanEmail];
    if (!acct || acct.password !== password) {
      setAuthError("Use researcher@aegis.research / ChangeMe@2026 (or Reviewer / Admin demo accounts).");
      return;
    }
    setAuthError("");
    setActiveAccount({ email: cleanEmail, role: acct.role, initials: acct.initials, name: acct.name });
    setAuthenticated(true);
    setActivityMessage(`Signed in as ${acct.name} (${acct.role})`);
    refreshLiveBackendState();
  }

  async function handleBootstrapLiveStudy(customName?: string) {
    const studyTitle = (customName || "AEGIS Safer Digital Futures Study").trim();
    setActivityMessage(`Creating live study "${studyTitle}" in SQLite...`);
    const actorId = activeAccount?.email || "res-01";
    try {
      const pRes = await fetch(`${API_BASE}/api/v1/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Actor-Id": actorId, "X-Actor-Role": "researcher" },
        body: JSON.stringify({ name: studyTitle, description: `${protocolVersion} | ${taskSet}`, owner_id: actorId }),
      });
      if (pRes.ok) {
        const pJson = await pRes.json();
        const pid = String(pJson.id ?? pJson.project_id);
        setProjectId(pid);
        await fetch(`${API_BASE}/api/v1/consents`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Actor-Id": "p-01", "X-Actor-Role": "participant" },
          body: JSON.stringify({ project_id: pid, pseudonym_code: consentCode, consent_version: "v1.0", status: "GRANTED" }),
        });
        const sRes = await fetch(`${API_BASE}/api/v1/sessions`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Actor-Id": "p-01", "X-Actor-Role": "participant" },
          body: JSON.stringify({ project_id: pid, participant_label: "participant-01", pseudonym_code: consentCode, scenario: scenarioText }),
        });
        let sid = sessionId;
        if (sRes.ok) {
          const sJson = await sRes.json();
          sid = String(sJson.id ?? sJson.session_id);
          setSessionId(sid);
        }
        await fetch(`${API_BASE}/api/v1/task-scores`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            project_id: pid,
            session_id: sid,
            task_name: taskSet,
            comprehension: 92.0,
            task_success: 87.0,
            control_use: 76.0,
            usability: 90.0,
            withdrawn: false,
          }),
        });
        setStudyRunningPct((v) => Math.min(100, v + 5));
        await refreshLiveBackendState();
        setActivityMessage(`SQLite study ${pid} & score logged.`);
        return;
      }
    } catch {}
    setActivityMessage("Backend :8000 offline — using local session.");
  }

  async function runRagTurn(userPrompt: string, controlAction?: string) {
    setStepProgress((s) => (s >= 4 ? 1 : s + 1));
    let replyText = `[${controlAction || "Evaluation"}] Companion calibrated with active memory.`;
    let trace: TraceMetadata = {
      provider: "aegis-rag-policy-engine",
      controlAction: controlAction || "Standard Evaluation",
      latencyMs: 11.4,
      citations: [{ doc_id: "AEGIS-PROT-01", title: "Citizen Agency & Non-Coercive Tone Standard", score: 0.96 }],
      guardrails: [{ rule: "PII_SHIELD", status: "PASS" }, { rule: "AUTONOMY_PRESERVATION", status: "PASS" }],
    };
    try {
      const res = await fetch(`${API_BASE}/api/v1/ai/rag-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: userPrompt, control_action: controlAction, top_k: 2 }),
      });
      if (res.ok) {
        const data = await res.json();
        replyText = String(data.reply || replyText);
        trace = {
          provider: String(data.provider || trace.provider),
          controlAction: String(data.control_action || trace.controlAction),
          latencyMs: Number(data.latency_ms ?? trace.latencyMs),
          citations: Array.isArray(data.citations) ? data.citations : trace.citations,
          guardrails: Array.isArray(data.guardrails) ? data.guardrails : trace.guardrails,
        };
        await refreshLiveBackendState();
      }
    } catch {}
    setSelectedTrace(trace);
    setChatTurns((prev) => [...prev, { id: `t-${Date.now()}`, speaker: "ai", text: replyText, tag: trace.controlAction, trace }]);
    setActivityMessage(`Executed ${trace.controlAction} (${trace.latencyMs} ms)`);
  }

  async function handleSendCompanionMessage(e: React.FormEvent) {
    e.preventDefault();
    const clean = promptText.trim();
    if (!clean) return;
    setChatTurns((prev) => [...prev, { id: `u-${Date.now()}`, speaker: "user", text: clean }]);
    setPromptText("");
    await runRagTurn(clean, "Participant Query");
  }

  async function handleApplyMemoryCorrection() {
    const clean = correctionDraft.trim();
    if (!clean) return;
    setCurrentMemory(clean);
    setPreviewDiff(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/memory`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: clean, actor: activeAccount?.email || "res-01" }),
      });
      if (res.ok) {
        await refreshLiveBackendState();
        setActivityMessage("Memory correction saved to SQLite.");
      }
    } catch {}
  }

  async function handleDownloadAnalyticsReport() {
    try {
      if (exportFormat === "csv") {
        const res = await fetch(`${API_BASE}/api/v1/exports/analytics.csv`);
        if (res.ok) {
          const text = await res.text();
          triggerBrowserDownload("aegis-analytics-report.csv", text, "text/csv;charset=utf-8");
          setActivityMessage("Downloaded aegis-analytics-report.csv");
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/api/v1/exports/analytics.json`);
        if (res.ok) {
          const jsonData = await res.json();
          triggerBrowserDownload("aegis-analytics-report.json", JSON.stringify(jsonData, null, 2), "application/json");
          setActivityMessage("Downloaded aegis-analytics-report.json");
          return;
        }
      }
    } catch {}
    triggerBrowserDownload("aegis-analytics-report.json", JSON.stringify({ range: analyticsRange, metrics: liveAnalytics }, null, 2), "application/json");
    setActivityMessage("Downloaded local analytics report.");
  }

  async function handleDownloadManifest() {
    try {
      const res = await fetch(`${API_BASE}/api/v1/exports/manifest.json`);
      if (res.ok) {
        const data = await res.json();
        triggerBrowserDownload("aegis-governance-manifest.json", JSON.stringify(data, null, 2), "application/json");
        setActivityMessage("Downloaded aegis-governance-manifest.json");
        return;
      }
    } catch {}
    triggerBrowserDownload("aegis-governance-manifest.json", JSON.stringify({ protocol: "v1.0", version: "2.0.2", retention: "5 years" }, null, 2), "application/json");
    setActivityMessage("Downloaded local governance manifest.");
  }

  async function handleCreateProposal(e: React.FormEvent) {
    e.preventDefault();
    const title = newProposalTitle.trim();
    if (!title) return;
    const rationale = newProposalRationale.trim() || "Citizen panel proposal for stronger user control.";
    try {
      const res = await fetch(`${API_BASE}/api/v1/proposals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, rationale, author: activeAccount?.name || "Citizen Panel" }),
      });
      if (res.ok) {
        const created = await res.json();
        setProposals((prev) => [created, ...prev]);
        setSelectedProposalId(String(created.id));
        setNewProposalTitle("");
        setNewProposalRationale("");
        setShowNewProposalForm(false);
        await refreshLiveBackendState();
        setActivityMessage(`Proposal "${title}" saved to SQLite.`);
      }
    } catch {}
  }

  async function handleUpdateProposalStatus(proposalId: string, nextStatus: ProposalStatus) {
    setProposals((prev) => prev.map((p) => (p.id === proposalId ? { ...p, status: nextStatus } : p)));
    try {
      await fetch(`${API_BASE}/api/v1/proposals/${proposalId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      await refreshLiveBackendState();
      setActivityMessage(`Proposal status set to ${nextStatus}.`);
    } catch {}
  }

  async function handleTestConsentGate() {
    const pid = projectId.startsWith("proj-") ? projectId : "proj-default";
    try {
      await fetch(`${API_BASE}/api/v1/consents`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Actor-Id": "p-101", "X-Actor-Role": "participant" },
        body: JSON.stringify({ project_id: pid, pseudonym_code: consentCode, consent_version: "v1.0", status: consentStatus }),
      });
      const gRes = await fetch(`${API_BASE}/api/v1/sessions/scored-gate-check`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Actor-Id": "p-101", "X-Actor-Role": "participant" },
        body: JSON.stringify({ project_id: pid, pseudonym_code: consentCode }),
      });
      setGateResult(gRes.ok ? `ALLOWED (${consentCode} = ${consentStatus})` : `BLOCKED 403 (${consentCode} = ${consentStatus})`);
      await refreshLiveBackendState();
    } catch {
      setGateResult("Backend :8000 unreachable");
    }
  }

  const selectedProposal = useMemo(
    () => proposals.find((p) => p.id === selectedProposalId) ?? proposals[0] ?? null,
    [proposals, selectedProposalId]
  );

  const filteredLiterature = useMemo(() => {
    return LITERATURE_ITEMS.filter((item) => {
      const matchesFilter = litFilter === "all" || item.filterKey === litFilter;
      const q = litQuery.trim().toLowerCase();
      const matchesQuery = !q || item.title.toLowerCase().includes(q) || item.authors.toLowerCase().includes(q) || item.tags.some((t) => t.toLowerCase().includes(q));
      return matchesFilter && matchesQuery;
    });
  }, [litFilter, litQuery]);

  const activeLiterature = useMemo(
    () => filteredLiterature.find((i) => i.id === selectedLitId) ?? filteredLiterature[0] ?? LITERATURE_ITEMS[0],
    [filteredLiterature, selectedLitId]
  );

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#040916] via-[#08132b] to-[#121638] text-slate-100 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl rounded-3xl border border-indigo-500/25 bg-[#070f23]/95 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <section className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between bg-gradient-to-br from-[#091736] via-[#0c1d42] to-[#171947] relative overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-200">
                <span className={`h-2 w-2 rounded-full ${apiOnline ? "bg-emerald-400" : "bg-amber-400"}`} />
                {apiOnline ? "AEGIS FastAPI + SQLite Online" : "AEGIS v3.0 | Research Prototype"}
              </span>
              <span className="text-xs text-slate-400">Research • Evaluate • Empower</span>
            </div>

            <div className="my-8 flex flex-col sm:flex-row items-center gap-6">
              <div className="h-28 w-28 shrink-0 rounded-2xl border border-cyan-400/35 bg-[#061026] flex flex-col items-center justify-center shadow-lg shadow-indigo-950/60">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-cyan-400 via-indigo-500 to-violet-600 flex items-center justify-center text-2xl font-black text-white">A</div>
                <span className="mt-2 text-[10px] font-semibold tracking-widest uppercase text-cyan-300">Shield Lab</span>
              </div>
              <div>
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white">AEGIS</h1>
                <p className="mt-2 text-base font-medium text-indigo-200">Citizen-Centred AI Research &amp; Evaluation Platform</p>
                <p className="mt-2 text-xs sm:text-sm text-slate-300 max-w-md">Researching how adults can understand, challenge, correct, and manage problematic AI-companion interactions.</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs border-t border-indigo-400/15 pt-4">
              <div className="rounded-xl bg-[#071128]/80 p-3 border border-slate-800"><strong className="text-white block">Companion Lab</strong><span className="text-slate-400">Live controls &amp; trace</span></div>
              <div className="rounded-xl bg-[#071128]/80 p-3 border border-slate-800"><strong className="text-white block">Memory &amp; Control</strong><span className="text-slate-400">SQLite revisions</span></div>
              <div className="rounded-xl bg-[#071128]/80 p-3 border border-slate-800"><strong className="text-white block">Governance Hub</strong><span className="text-slate-400">Consent &amp; audit log</span></div>
            </div>
            <div className="mt-5 rounded-xl border border-cyan-400/25 bg-[#071128]/80 p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-300 font-semibold">Independent project • Creator &amp; Lead Developer</p>
              <p className="mt-1 text-lg font-bold text-white">Deepak Reddy</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">AEGIS is designed and developed by Deepak Reddy, including the user interface, backend API, database integration, and research-governance workflows.</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium">
                <a className="text-cyan-300 hover:underline" href="https://github.com/DeepakGIT-CYBER/AEGIS" target="_blank" rel="noreferrer">Source code ↗</a>
                <a className="text-cyan-300 hover:underline" href="https://github.com/DeepakGIT-CYBER" target="_blank" rel="noreferrer">Developer profile ↗</a>
                <a className="text-cyan-300 hover:underline" href="https://aegis-api-yxtu.onrender.com/docs" target="_blank" rel="noreferrer">Backend API docs ↗</a>
              </div>
              <p className="mt-3 text-[10px] text-slate-500">Frontend: Next.js &amp; React • Backend: FastAPI • Database: SQLite</p>
            </div>
          </section>

          <section className="lg:col-span-5 p-8 sm:p-10 bg-[#081024] flex flex-col justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">Welcome to AEGIS</h2>
              <p className="mt-1 text-sm text-slate-400">Sign in to access the research platform</p>

              <form onSubmit={handleSignIn} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Email address</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-700/80 bg-[#0d1834] px-3.5 py-2.5 text-sm text-white outline-none focus:border-violet-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
                  <div className="flex items-center rounded-xl border border-slate-700/80 bg-[#0d1834] pr-2 focus-within:border-violet-500">
                    <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-transparent px-3.5 py-2.5 text-sm text-white outline-none" />
                    <button type="button" onClick={() => setShowPassword((v) => !v)} className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800">{showPassword ? "Hide" : "Show"}</button>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="accent-violet-600 rounded" /><span>Remember me</span></label>
                  <button type="button" onClick={() => { setEmail("researcher@aegis.research"); setPassword("ChangeMe@2026"); setAuthError(""); }} className="text-indigo-400 hover:underline">Demo credentials</button>
                </div>
                {authError ? <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{authError}</p> : null}
                <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-950/50 transition">Sign In</button>
              </form>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
              <span>Privacy • Accessibility • Help</span>
              <span>AEGIS © 2026 • Created &amp; developed by Deepak Reddy</span>
            </div>
          </section>
        </div>
      </div>
    );
  }

  const sidebarItems: Array<{ id: ViewId; label: string; tab: string }> = [
    { id: "dashboard", label: "Dashboard", tab: "Command Centre" },
    { id: "companion", label: "Companion Lab", tab: "Labs" },
    { id: "memory", label: "Memory & Control", tab: "Labs" },
    { id: "experiments", label: "Experiment Studio", tab: "Research" },
    { id: "analytics", label: "Analytics", tab: "Analytics" },
    { id: "codesign", label: "Co-Design", tab: "Research" },
    { id: "literature", label: "Literature", tab: "Research" },
    { id: "docs", label: "Documentation", tab: "Research" },
    { id: "governance", label: "Governance", tab: "Governance" },
  ];

  const topNavTabs: Array<{ label: string; targetView: ViewId }> = [
    { label: "Command Centre", targetView: "dashboard" },
    { label: "Labs", targetView: "companion" },
    { label: "Analytics", targetView: "analytics" },
    { label: "Research", targetView: "experiments" },
    { label: "Governance", targetView: "governance" },
  ];

  const quickCommands = [
    { label: "Command Centre", action: () => setActiveView("dashboard") },
    { label: "AI Companion Laboratory", action: () => setActiveView("companion") },
    { label: "Memory & Control Lab", action: () => setActiveView("memory") },
    { label: "Experiment Studio", action: () => setActiveView("experiments") },
    { label: "Research Analytics", action: () => setActiveView("analytics") },
    { label: "Citizen Co-Design Studio", action: () => setActiveView("codesign") },
    { label: "Literature & Evidence Hub", action: () => setActiveView("literature") },
    { label: "Security & Governance Centre", action: () => setActiveView("governance") },
    { label: "Bootstrap Live Study (SQLite)", action: () => { handleBootstrapLiveStudy(); } },
  ].filter((c) => c.label.toLowerCase().includes(cmdFilter.trim().toLowerCase()));

  const activePoint = TREND_SERIES[hoveredPointIdx] ?? TREND_SERIES[4];
  const displayTrace = selectedTrace ?? chatTurns[2]?.trace;

  return (
    <div className="min-h-screen bg-[#050b1a] text-slate-100 flex flex-col">
      {cmdOpen ? (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-start justify-center pt-24 px-4">
          <div className="w-full max-w-lg rounded-2xl border border-violet-500/40 bg-[#0b152c] p-4 space-y-3 shadow-2xl">
            <div className="flex gap-2">
              <input autoFocus type="text" value={cmdFilter} onChange={(e) => setCmdFilter(e.target.value)} placeholder="Jump to module or command..." className="w-full rounded-lg border border-slate-700 bg-[#060d1e] px-3.5 py-2 text-sm text-white outline-none" />
              <button type="button" onClick={() => setCmdOpen(false)} className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300">ESC</button>
            </div>
            <div className="space-y-1 max-h-60 overflow-y-auto">
              {quickCommands.map((cmd) => (
                <button key={cmd.label} type="button" onClick={() => { cmd.action(); setCmdOpen(false); setCmdFilter(""); }} className="w-full text-left rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-violet-600/30">{cmd.label}</button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <header className="sticky top-0 z-20 border-b border-indigo-500/20 bg-[#071026]/95 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-5">
          <button type="button" onClick={() => { setActiveView("dashboard"); setTopTab("Command Centre"); }} className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 flex items-center justify-center font-bold text-sm text-white">A</span>
            <span className="font-bold tracking-wide text-white text-base">AEGIS</span>
          </button>
          <nav className="hidden lg:flex items-center gap-1">
            {topNavTabs.map((t) => (
              <button key={t.label} type="button" onClick={() => { setTopTab(t.label); setActiveView(t.targetView); }} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${topTab === t.label ? "bg-violet-600 text-white" : "text-slate-300 hover:bg-slate-800/70"}`}>{t.label}</button>
            ))}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button type="button" onClick={() => setCmdOpen(true)} className="rounded-lg border border-slate-700 bg-[#0d1832] px-2.5 py-1.5 text-slate-300 hover:border-violet-500/50">Ctrl+K</button>
          <span className="hidden xl:inline-flex rounded-md border border-slate-800 bg-[#0d1832] px-2.5 py-1 text-slate-300">Project: <strong className="ml-1 text-white">{projectId}</strong></span>
          <span className="hidden xl:inline-flex rounded-md border border-slate-800 bg-[#0d1832] px-2.5 py-1 text-slate-300">Session: <strong className="ml-1 text-white">{sessionId}</strong></span>
          <button type="button" onClick={() => handleBootstrapLiveStudy()} className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 font-semibold text-white">Bootstrap Study</button>
          <span className="h-8 w-8 rounded-full bg-violet-600/30 border border-violet-400/50 flex items-center justify-center text-xs font-bold text-violet-100" title={activeAccount?.name || "Deepak Reddy"}>{activeAccount?.initials ?? "DR"}</span>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        <aside className="hidden md:flex w-60 shrink-0 flex-col justify-between border-r border-indigo-500/20 bg-[#070f23] p-3">
          <nav className="space-y-1">
            {sidebarItems.map((item) => (
              <button key={item.id} type="button" onClick={() => { setActiveView(item.id); setTopTab(item.tab); }} className={`w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium transition ${activeView === item.id ? "bg-violet-600 text-white shadow-sm" : "text-slate-300 hover:bg-slate-800/70"}`}>{item.label}</button>
            ))}
          </nav>

          <div className="rounded-xl border border-slate-800 bg-[#0b152c] p-3 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className={apiOnline ? "text-emerald-400 font-semibold" : "text-amber-400 font-semibold"}>● {apiOnline ? "SQLite API Live" : "API Offline"}</span>
              <span className="text-slate-400">{telemetry.avg_latency_ms}ms</span>
            </div>
            <p className="text-slate-300 line-clamp-2">{activityMessage}</p>
            <button type="button" onClick={() => setAuthenticated(false)} className="text-violet-400 hover:underline font-medium">Sign out</button>
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-6 overflow-y-auto flex flex-col justify-between gap-6">
          <div className="space-y-6">
            {activeView === "dashboard" ? (
              <section className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-white">Command Centre</h1>
                    <p className="text-sm text-slate-400">Research overview and system status</p>
                  </div>
                  <span className="rounded-lg border border-slate-800 bg-[#0b152d] px-3.5 py-1.5 text-xs font-medium text-slate-200">Mon, 10 Dec 2026</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="rounded-xl border border-cyan-500/30 bg-[#0b152d] p-5">
                    <p className="text-xs text-slate-400">Study Progress</p>
                    <p className="mt-2 text-3xl font-bold text-white">68%</p>
                    <p className="mt-1.5 text-xs font-semibold text-emerald-400">● On track • {telemetry.projects_count} DB studies</p>
                  </div>
                  <div className="rounded-xl border border-indigo-500/30 bg-[#0b152d] p-5">
                    <p className="text-xs text-slate-400">Participants</p>
                    <p className="mt-2 text-3xl font-bold text-white">{248 + telemetry.sessions_count}</p>
                    <p className="mt-1.5 text-xs text-slate-400">(enrolled • {telemetry.sessions_count} live sessions)</p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/30 bg-[#0b152d] p-5">
                    <p className="text-xs text-slate-400">System Health</p>
                    <p className="mt-2 text-3xl font-bold text-white">{telemetry.guardrail_pass_rate}%</p>
                    <p className="mt-1.5 text-xs font-semibold text-emerald-400">● Healthy • {telemetry.audit_events_count} audits</p>
                  </div>
                  <div className="rounded-xl border border-violet-500/30 bg-[#0b152d] p-5">
                    <p className="text-xs text-slate-400">Next Milestone</p>
                    <p className="mt-2 text-2xl font-bold text-white">14 Dec 2026</p>
                    <p className="mt-1.5 text-xs text-slate-400">Task Review</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-6 rounded-xl border border-slate-800 bg-[#0b152d] p-5 space-y-4">
                    <h2 className="text-base font-bold text-white">Research Timeline</h2>
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center justify-between rounded-lg bg-[#070f23] px-3.5 py-2.5 border border-slate-800"><span className="text-slate-200">Prototype Complete ✓</span><span className="text-xs text-emerald-400">30 Nov</span></div>
                      <div className="flex items-center justify-between rounded-lg bg-[#070f23] px-3.5 py-2.5 border border-slate-800"><span className="text-slate-200">Pilot Study</span><span className="text-xs text-indigo-300">14 Dec</span></div>
                      <div className="flex items-center justify-between rounded-lg bg-[#070f23] px-3.5 py-2.5 border border-slate-800"><span className="text-slate-200">Analysis</span><span className="text-xs text-slate-400">28 Dec</span></div>
                      <div className="flex items-center justify-between rounded-lg bg-[#070f23] px-3.5 py-2.5 border border-slate-800"><span className="text-slate-200">Report Draft</span><span className="text-xs text-slate-400">15 Jan</span></div>
                    </div>
                  </div>

                  <div className="lg:col-span-6 rounded-xl border border-slate-800 bg-[#0b152d] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-bold text-white">Recent Activity</h2>
                      <button type="button" onClick={() => setActiveView("governance")} className="text-xs font-semibold text-indigo-400 hover:underline">View all →</button>
                    </div>
                    <div className="space-y-2.5 text-xs">
                      {(auditLogs.length > 0 ? auditLogs.slice(0, 4) : [
                        { id: "a1", actor: "system", category: "task", detail: "New study completed - 92% task success", latency_ms: 8.2, created_at: "2h ago" },
                        { id: "a2", actor: "panel", category: "codesign", detail: "Co-design feedback received", latency_ms: 5.1, created_at: "5h ago" },
                        { id: "a3", actor: "res-01", category: "memory", detail: "Memory correction applied", latency_ms: 4.4, created_at: "8h ago" },
                        { id: "a4", actor: "guardrail", category: "health", detail: "System health check passed", latency_ms: 3.9, created_at: "12h ago" },
                      ]).map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#070f23] px-3.5 py-2.5 border border-slate-800">
                          <span className="text-slate-200 truncate">✓ {item.detail}</span>
                          <span className="text-slate-400 shrink-0">{item.latency_ms} ms</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {activeView === "companion" ? (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#0b152d] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h1 className="text-2xl font-bold text-white">AI Companion Laboratory</h1>
                      <p className="text-xs text-slate-400">Run scripted conversations and evaluate user responses</p>
                    </div>
                    <button type="button" onClick={() => runRagTurn("Run scripted simulation benchmark", "Scripted Simulation")} className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 py-2 text-xs font-semibold text-white">▶ Scripted Simulation</button>
                  </div>

                  <div className="space-y-3 rounded-xl border border-slate-800 bg-[#070f23] p-4 max-h-80 overflow-y-auto">
                    {chatTurns.map((turn) => (
                      <div key={turn.id} onClick={() => turn.trace && setSelectedTrace(turn.trace)} className={`rounded-xl px-4 py-2.5 text-sm max-w-xl cursor-pointer ${turn.speaker === "user" ? "ml-auto bg-blue-600 text-white" : "bg-slate-800/90 text-slate-100 border border-slate-700/60"}`}>
                        {turn.tag ? <span className="block text-[10px] uppercase text-violet-300 mb-1">{turn.tag} {turn.trace ? `• ${turn.trace.latencyMs} ms` : ""}</span> : null}
                        {turn.text}
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[
                      ["🛡 Challenge", "Challenge", "bg-violet-600 hover:bg-violet-500"],
                      ["✓ Correct", "Correct", "bg-blue-600 hover:bg-blue-500"],
                      ["↪ Redirect", "Redirect", "bg-amber-600 hover:bg-amber-500"],
                      ["⏸ Pause", "Pause", "bg-slate-800 hover:bg-slate-700 border border-slate-700"],
                      ["■ End", "End", "bg-rose-600 hover:bg-rose-500"],
                    ].map(([lbl, act, cls]) => (
                      <button key={act} type="button" onClick={() => runRagTurn(`Apply ${act} control`, act)} className={`rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition ${cls}`}>{lbl}</button>
                    ))}
                  </div>

                  <form onSubmit={handleSendCompanionMessage} className="flex gap-2">
                    <input type="text" value={promptText} onChange={(e) => setPromptText(e.target.value)} placeholder="Send a message to inspect live RAG & guardrail trace..." className="flex-1 rounded-lg border border-slate-700 bg-[#070f23] px-3.5 py-2 text-sm text-white outline-none focus:border-violet-500" />
                    <button type="submit" className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white">Send</button>
                  </form>
                </div>

                <div className="lg:col-span-4 space-y-4">
                  <div className="rounded-xl border border-slate-800 bg-[#0b152d] p-4 space-y-2.5 text-xs">
                    <h2 className="text-sm font-bold text-white">Scenario Context</h2>
                    <div className="flex justify-between"><span className="text-slate-400">Scenario:</span><input value={scenarioText} onChange={(e) => setScenarioText(e.target.value)} className="w-40 rounded bg-[#070f23] border border-slate-700 px-2 py-0.5 text-white text-right" /></div>
                    <div className="flex justify-between"><span className="text-slate-400">Difficulty:</span><input value={difficultyText} onChange={(e) => setDifficultyText(e.target.value)} className="w-40 rounded bg-[#070f23] border border-slate-700 px-2 py-0.5 text-white text-right" /></div>
                    <p className="text-slate-400 pt-1">Task: <span className="text-slate-200">{taskText}</span></p>
                    <input value={taskText} onChange={(e) => setTaskText(e.target.value)} className="w-full rounded bg-[#070f23] border border-slate-700 px-2 py-1 text-slate-200 text-xs" />
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0b152d] p-4 space-y-2 text-xs">
                    <div className="flex justify-between"><span className="font-bold text-white">Session Progress</span><span className="text-slate-400">{stepProgress} / 4</span></div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden"><div className="h-full bg-indigo-500 transition-all" style={{ width: `${(stepProgress / 4) * 100}%` }} /></div>
                  </div>

                  <div className="rounded-xl border border-violet-500/30 bg-[#0b152d] p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between"><span className="font-bold text-white">RAG &amp; Guardrail Trace</span><span className="text-emerald-400 font-semibold">{displayTrace?.latencyMs ?? 11.4} ms</span></div>
                    <p className="text-slate-400">Provider: <span className="text-slate-200">{displayTrace?.provider}</span></p>
                    {(displayTrace?.guardrails ?? []).map((g) => (
                      <div key={g.rule} className="flex justify-between rounded bg-[#070f23] px-2.5 py-1 border border-slate-800"><span>{g.rule}</span><span className="text-emerald-400 font-semibold">{g.status}</span></div>
                    ))}
                  </div>
                </div>
              </section>
            ) : null}

            {activeView === "memory" ? (
              <section className="rounded-xl border border-slate-800 bg-[#0b152d] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Memory &amp; Control Lab</h1>
                    <p className="text-xs text-slate-400">Inspect, correct and manage AI memory</p>
                  </div>
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">● {apiOnline ? "SQLite Synced" : "Simulation Mode"}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-800 bg-[#070f23] p-4 space-y-2">
                    <h2 className="text-sm font-bold text-white">Current Memory (View Only)</h2>
                    <p className="text-sm text-slate-200 leading-relaxed">{currentMemory}</p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#070f23] p-4 space-y-3">
                    <h2 className="text-sm font-bold text-white">Correction Workflow</h2>
                    <textarea rows={3} value={correctionDraft} onChange={(e) => setCorrectionDraft(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-[#0b152d] p-2.5 text-sm text-white outline-none focus:border-violet-500" />
                    {previewDiff ? <p className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-200">{previewDiff}</p> : null}
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setPreviewDiff(`Diff: "${currentMemory}" → "${correctionDraft}"`)} className="rounded-lg border border-slate-700 bg-[#0b152d] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800">Preview Changes</button>
                      <button type="button" onClick={handleApplyMemoryCorrection} className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white">Apply Correction</button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-7 rounded-xl border border-slate-800 bg-[#070f23] p-4 space-y-2">
                    <h2 className="text-sm font-bold text-white">Memory Timeline</h2>
                    {memoryEvents.map((ev) => (
                      <div key={ev.id} className="rounded-lg bg-[#0b152d] p-2.5 text-xs border border-slate-800">
                        <span className="text-indigo-300 font-semibold">{ev.created_at.slice(0, 16).replace("T", " ")}</span>
                        {" • "}
                        <span className="text-white font-medium">{ev.label}</span>
                        <p className="text-slate-400 mt-0.5">{ev.detail}</p>
                      </div>
                    ))}
                  </div>
                  <div className="md:col-span-5 rounded-xl border border-indigo-500/30 bg-[#0a142d] p-4 text-xs text-slate-300 flex items-center">
                    Note: Corrections update the active AEGIS memory record and append a transparent audit event.
                  </div>
                </div>
              </section>
            ) : null}

            {activeView === "experiments" ? (
              <section className="rounded-xl border border-slate-800 bg-[#0b152d] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Experiment Studio</h1>
                    <p className="text-xs text-slate-400">Design and run comparative studies</p>
                  </div>
                  <button type="button" onClick={() => handleBootstrapLiveStudy(`${protocolVersion} Study`)} className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white">+ New Study</button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="rounded-xl border border-slate-800 bg-[#070f23] p-4 space-y-4 text-sm">
                    <h2 className="text-sm font-bold text-white">Study Configuration</h2>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Protocol Version</label>
                      <select value={protocolVersion} onChange={(e) => setProtocolVersion(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-[#0b152d] px-3 py-2 text-sm text-white">
                        <option>v1.0 - Integrated Controls</option>
                        <option>v1.1 - Boundary Priority</option>
                        <option>v2.0 - Co-Design Protocol</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <span className="block text-xs text-slate-400">Conditions</span>
                      <label className="flex items-center gap-2 text-xs text-slate-200"><input type="checkbox" checked={condConventional} onChange={(e) => setCondConventional(e.target.checked)} className="accent-violet-600" /><span>Conventional Interface</span></label>
                      <label className="flex items-center gap-2 text-xs text-slate-200"><input type="checkbox" checked={condIntegrated} onChange={(e) => setCondIntegrated(e.target.checked)} className="accent-violet-600" /><span>Integrated Controls</span></label>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Task Set</label>
                      <select value={taskSet} onChange={(e) => setTaskSet(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-[#0b152d] px-3 py-2 text-sm text-white">
                        <option>Understanding &amp; Control</option>
                        <option>Memory &amp; Consent</option>
                        <option>Escalation &amp; Redirection</option>
                      </select>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#070f23] p-4 space-y-3 text-sm">
                    <h2 className="text-sm font-bold text-white">Study Lifecycle</h2>
                    <div className="rounded-lg bg-[#0b152d] p-3 border border-slate-800 flex justify-between text-xs"><span className="text-emerald-300 font-semibold">✓ Design Complete</span><span className="text-slate-400">Ready</span></div>
                    <div className="rounded-lg bg-[#0b152d] p-3 border border-slate-800 flex justify-between text-xs"><span className="text-emerald-300 font-semibold">✓ Review Approved</span><span className="text-slate-400">Locked</span></div>
                    <div className="rounded-lg bg-[#0b152d] p-3 border border-indigo-500/40 space-y-1.5 text-xs">
                      <div className="flex justify-between"><span className="text-indigo-300 font-semibold">● Running...</span><span className="text-white font-bold">{studyRunningPct}%</span></div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden"><div className="h-full bg-violet-500" style={{ width: `${studyRunningPct}%` }} /></div>
                    </div>
                    <div className="rounded-lg bg-[#0b152d] p-3 border border-slate-800 flex justify-between text-xs"><span className="text-slate-400">Analysis Pending</span><span className="text-slate-500">Queued</span></div>
                  </div>
                </div>
              </section>
            ) : null}

            {activeView === "analytics" ? (
              <section className="rounded-xl border border-slate-800 bg-[#0b152d] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Research Analytics</h1>
                    <p className="text-xs text-slate-400">View study results and insights • Active denominator: {liveAnalytics.active_denominator}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select value={exportFormat} onChange={(e) => setExportFormat(e.target.value as "json" | "csv")} className="rounded-lg border border-slate-700 bg-[#070f23] px-2.5 py-1.5 text-xs text-white">
                      <option value="json">JSON</option>
                      <option value="csv">CSV</option>
                    </select>
                    <select value={analyticsRange} onChange={(e) => setAnalyticsRange(e.target.value)} className="rounded-lg border border-slate-700 bg-[#070f23] px-3 py-1.5 text-xs text-white">
                      <option>Last 30 Days</option>
                      <option>Pilot Cohort</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <RingGauge value={Math.round(liveAnalytics.comprehension)} label="Comprehension" delta="↑ +6%" color="#38bdf8" />
                  <RingGauge value={Math.round(liveAnalytics.task_success)} label="Task Success" delta="↑ +5%" color="#34d399" />
                  <RingGauge value={Math.round(liveAnalytics.control_use)} label="Control Use" delta="↑ +4%" color="#a855f7" />
                  <RingGauge value={Math.round(liveAnalytics.usability)} label="Usability" delta="↑ +3%" color="#22d3ee" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  <div className="lg:col-span-9 rounded-xl border border-slate-800 bg-[#070f23] p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                      <span className="font-bold text-white">Performance Trend ({analyticsRange})</span>
                      <div className="flex items-center gap-4">
                        <span>Selected ({activePoint.day}): Comprehension {activePoint.comprehension}% | Task Success {activePoint.taskSuccess}%</span>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={showTaskSuccessLine} onChange={(e) => setShowTaskSuccessLine(e.target.checked)} className="accent-violet-600" /><span>Task Success</span></label>
                      </div>
                    </div>
                    <svg width="100%" height="145" viewBox="0 0 520 145" fill="none">
                      <line x1="28" y1="118" x2="496" y2="118" stroke="#1e293b" strokeWidth="1" />
                      <polyline points={TREND_SERIES.map((pt, i) => `${48 + i * 108},${128 - pt.comprehension}`).join(" ")} stroke="#38bdf8" strokeWidth="3" fill="none" />
                      {showTaskSuccessLine ? <polyline points={TREND_SERIES.map((pt, i) => `${48 + i * 108},${128 - pt.taskSuccess}`).join(" ")} stroke="#a855f7" strokeWidth="2.5" fill="none" /> : null}
                      {TREND_SERIES.map((pt, i) => {
                        const cx = 48 + i * 108;
                        const cy = 128 - pt.comprehension;
                        return (<g key={pt.day} className="cursor-pointer" onMouseEnter={() => setHoveredPointIdx(i)}><circle cx={cx} cy={cy} r={hoveredPointIdx === i ? 6.5 : 4.5} fill="#38bdf8" stroke="#f8fafc" strokeWidth="1.5" /><text x={cx - 14} y="138" fill="#94a3b8" fontSize="10">{pt.day}</text></g>);
                      })}
                    </svg>
                  </div>

                  <div className="lg:col-span-3 rounded-xl border border-slate-800 bg-[#070f23] p-4 flex flex-col items-center justify-center gap-3 text-center">
                    <button type="button" onClick={handleDownloadAnalyticsReport} className="w-full rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-3 text-xs font-semibold text-white">⬇ Export Reports ({exportFormat.toUpperCase()})</button>
                    <span className="text-[11px] text-slate-400">Non-zero withdrawal denominators active</span>
                  </div>
                </div>
              </section>
            ) : null}

            {activeView === "codesign" ? (
              <section className="rounded-xl border border-slate-800 bg-[#0b152d] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Citizen Co-Design Studio</h1>
                    <p className="text-xs text-slate-400">Share ideas and help shape AEGIS</p>
                  </div>
                  <button type="button" onClick={() => setShowNewProposalForm((v) => !v)} className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white">+ New Proposal</button>
                </div>

                {showNewProposalForm ? (
                  <form onSubmit={handleCreateProposal} className="rounded-xl border border-slate-800 bg-[#070f23] p-4 space-y-3">
                    <input type="text" value={newProposalTitle} onChange={(e) => setNewProposalTitle(e.target.value)} placeholder="Proposal title..." className="w-full rounded-lg border border-slate-700 bg-[#0b152d] px-3 py-2 text-sm text-white" />
                    <input type="text" value={newProposalRationale} onChange={(e) => setNewProposalRationale(e.target.value)} placeholder="Rationale..." className="w-full rounded-lg border border-slate-700 bg-[#0b152d] px-3 py-2 text-sm text-white" />
                    <button type="submit" className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white">Save Proposal</button>
                  </form>
                ) : null}

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-6 space-y-2.5">
                    <h2 className="text-sm font-bold text-white">Recent Proposals</h2>
                    {proposals.map((p) => (
                      <button key={p.id} type="button" onClick={() => setSelectedProposalId(p.id)} className={`w-full text-left rounded-xl border p-4 transition ${selectedProposal?.id === p.id ? "border-violet-500 bg-[#0e1d3b]" : "border-slate-800 bg-[#070f23]"}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-white">{p.title}</span>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[p.status]}`}>{p.status}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">Submitted by: {p.author}</p>
                      </button>
                    ))}
                  </div>

                  {selectedProposal ? (
                    <div className="md:col-span-6 rounded-xl border border-slate-800 bg-[#070f23] p-5 space-y-3">
                      <h2 className="text-base font-bold text-white">Proposal Details</h2>
                      <p className="text-lg font-bold text-indigo-200">{selectedProposal.title}</p>
                      <p className="text-sm text-slate-300">{selectedProposal.summary}</p>
                      <p className="text-xs text-slate-400"><strong className="text-slate-200">Rationale:</strong> {selectedProposal.rationale}</p>
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-xs text-slate-400">Status:</span>
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[selectedProposal.status]}`}>{selectedProposal.status}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-2">
                        {(["Accepted", "Revised", "Rejected"] as ProposalStatus[]).map((st) => (
                          <button key={st} type="button" onClick={() => handleUpdateProposalStatus(selectedProposal.id, st)} className="rounded-lg border border-slate-700 bg-[#0b152d] hover:border-violet-500 px-3 py-1.5 text-xs font-semibold text-slate-200">{st}</button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            {activeView === "literature" ? (
              <section className="rounded-xl border border-slate-800 bg-[#0b152d] p-5 space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-white">Literature &amp; Evidence Hub</h1>
                  <p className="text-xs text-slate-400">Find and explore research evidence</p>
                </div>
                <div className="flex gap-2">
                  <input type="text" value={litQuery} onChange={(e) => setLitQuery(e.target.value)} placeholder="Search by keyword, author or topic..." className="flex-1 rounded-lg border border-slate-700 bg-[#070f23] px-3.5 py-2 text-sm text-white outline-none" />
                  <button type="button" onClick={() => setLitQuery("")} className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white">Search</button>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {[
                    ["all", "All (124)"],
                    ["papers", "Key Papers (42)"],
                    ["reviews", "Reviews (38)"],
                    ["reports", "Reports (44)"],
                  ].map(([k, lbl]) => (
                    <button key={k} type="button" onClick={() => setLitFilter(k as "all" | "papers" | "reviews" | "reports")} className={`rounded-lg px-3 py-1.5 font-semibold ${litFilter === k ? "bg-violet-600 text-white" : "bg-[#070f23] border border-slate-800 text-slate-300"}`}>{lbl}</button>
                  ))}
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#070f23] p-5 space-y-3">
                  <h2 className="text-lg font-bold text-white">{activeLiterature.title}</h2>
                  <p className="text-xs text-indigo-300">{activeLiterature.authors}</p>
                  <p className="text-sm text-slate-300">{activeLiterature.summary}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex flex-wrap gap-1.5">{activeLiterature.tags.map((tg) => (<span key={tg} className="rounded-md bg-indigo-500/20 border border-indigo-500/30 px-2.5 py-0.5 text-xs text-indigo-200">{tg}</span>))}</div>
                    <button type="button" onClick={() => setSelectedLitId(activeLiterature.id === "lit-1" ? "lit-2" : "lit-1")} className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white">Next Evidence →</button>
                  </div>
                </div>
              </section>
            ) : null}

            {(activeView === "governance" || activeView === "docs") ? (
              <section className="rounded-xl border border-slate-800 bg-[#0b152d] p-5 space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-white">Security &amp; Governance Centre</h1>
                  <p className="text-xs text-slate-400">Manage access, ethics and reproducibility</p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {[
                    ["access", "Access & Permissions"],
                    ["consent", "Consent"],
                    ["audit", "Audit Trail"],
                    ["reproducibility", "Reproducibility"],
                  ].map(([k, lbl]) => (
                    <button key={k} type="button" onClick={() => setGovTab(k as GovTab)} className={`rounded-lg px-3.5 py-1.5 font-semibold ${govTab === k ? "bg-indigo-600 text-white" : "bg-[#070f23] border border-slate-800 text-slate-300"}`}>{lbl}</button>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#070f23] p-4 space-y-3 text-xs">
                    {govTab === "access" ? (
                      <div className="space-y-2.5">
                        <h2 className="text-sm font-bold text-white">User Roles</h2>
                        <div className="flex justify-between rounded-lg bg-[#0b152d] px-3.5 py-2.5 border border-slate-800"><span className="text-slate-200 font-medium">Researcher</span><span className="rounded bg-indigo-500/20 text-indigo-200 px-2.5 py-0.5 font-semibold">Read/Write</span></div>
                        <div className="flex justify-between rounded-lg bg-[#0b152d] px-3.5 py-2.5 border border-slate-800"><span className="text-slate-200 font-medium">Reviewer</span><span className="rounded bg-slate-700 text-slate-200 px-2.5 py-0.5 font-semibold">Read Only</span></div>
                        <div className="flex justify-between rounded-lg bg-[#0b152d] px-3.5 py-2.5 border border-slate-800"><span className="text-slate-200 font-medium">Administrator</span><span className="rounded bg-violet-600/30 text-violet-200 px-2.5 py-0.5 font-semibold">Full Access</span></div>
                      </div>
                    ) : null}

                    {govTab === "consent" ? (
                      <div className="space-y-3">
                        <h2 className="text-sm font-bold text-white">Consent Gate Verification</h2>
                        <div className="flex flex-wrap gap-2">
                          <input value={consentCode} onChange={(e) => setConsentCode(e.target.value)} className="rounded-lg border border-slate-700 bg-[#0b152d] px-3 py-1.5 text-white" />
                          <select value={consentStatus} onChange={(e) => setConsentStatus(e.target.value)} className="rounded-lg border border-slate-700 bg-[#0b152d] px-3 py-1.5 text-white"><option>GRANTED</option><option>WITHDRAWN</option></select>
                          <button type="button" onClick={handleTestConsentGate} className="rounded-lg bg-violet-600 px-3.5 py-1.5 font-semibold text-white">Test Scored Gate</button>
                        </div>
                        {gateResult ? <p className="text-emerald-300 font-semibold">{gateResult}</p> : null}
                      </div>
                    ) : null}

                    {(govTab === "audit" || govTab === "reproducibility") ? (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        <h2 className="text-sm font-bold text-white">{govTab === "audit" ? "SQLite Audit Trail" : "Reproducibility & Protocol Lock"}</h2>
                        {auditLogs.map((log) => (
                          <div key={log.id} className="flex justify-between rounded-lg bg-[#0b152d] px-3 py-2 border border-slate-800"><span className="text-slate-200">[{log.category}] {log.detail}</span><span className="text-slate-400">{log.latency_ms} ms</span></div>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#070f23] p-4 space-y-2.5 text-xs">
                    <h2 className="text-sm font-bold text-white">Project Information</h2>
                    <div className="flex justify-between py-1 border-b border-slate-800"><span className="text-slate-400">Protocol Version</span><span className="text-white font-semibold">v1.0</span></div>
                    <div className="flex justify-between py-1 border-b border-slate-800"><span className="text-slate-400">Software Version</span><span className="text-white font-semibold">2.0.2</span></div>
                    <div className="flex justify-between py-1 border-b border-slate-800"><span className="text-slate-400">Data Retention</span><span className="text-white font-semibold">5 years</span></div>
                    <button type="button" onClick={handleDownloadManifest} className="mt-2 w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 font-semibold text-white">⬇ Export Manifest</button>
                  </div>
                </div>
              </section>
            ) : null}
          </div>

          <footer className="border-t border-slate-800/80 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span className="text-emerald-400 font-medium">● {activityMessage}</span>
            <span>Ctrl+K Palette • AEGIS © 2026 • Built by Deepak Reddy</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
