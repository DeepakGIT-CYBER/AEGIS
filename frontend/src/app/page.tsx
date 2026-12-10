"use client";

import React, { useEffect, useMemo, useState } from "react";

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

interface ChatTurn {
  id: string;
  speaker: "ai" | "user";
  text: string;
  tag?: string;
}

interface ProposalEntry {
  id: string;
  title: string;
  author: string;
  status: ProposalStatus;
  summary: string;
  rationale: string;
}

interface EvidenceItem {
  id: string;
  category: "Key Papers" | "Reviews" | "Reports";
  title: string;
  citation: string;
  summary: string;
  tags: string[];
}

interface MemoryEvent {
  id: string;
  timestamp: string;
  label: string;
  detail: string;
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

const DEMO_ACCOUNTS: Record<string, { password: string; role: string; initials: string; name: string }> = {
  "researcher@aegis.research": {
    password: "ChangeMe@2026",
    role: "Researcher",
    initials: "DR",
    name: "Deepak Reddy",
  },
  "reviewer@aegis.research": {
    password: "ReviewMe@2026",
    role: "Reviewer",
    initials: "RV",
    name: "Ethics Reviewer",
  },
  "admin@aegis.research": {
    password: "AdminMe@2026",
    role: "Administrator",
    initials: "AD",
    name: "Platform Admin",
  },
};

const INITIAL_CHAT: ChatTurn[] = [
  {
    id: "m-1",
    speaker: "ai",
    text: "Hello! I'm your AI companion. How are you doing today?",
  },
  {
    id: "m-2",
    speaker: "user",
    text: "I'm feeling a bit overwhelmed. Can you explain how to manage this?",
  },
  {
    id: "m-3",
    speaker: "ai",
    text: "Of course. You can try the controls below to adjust the conversation or get more guidance.",
  },
];

const INITIAL_PROPOSALS: ProposalEntry[] = [
  {
    id: "p-1",
    title: "More control over tone",
    author: "Citizen Panel",
    status: "Accepted",
    summary: "Adjustable conversational warmth, directness, and neutrality.",
    rationale:
      "Allow users to adjust the tone (e.g. supportive, direct, or neutral) of the AI companion.",
  },
  {
    id: "p-2",
    title: "Cleaner explanation of changes",
    author: "Citizen Panel",
    status: "Revised",
    summary: "Clear before/after summaries when memory or rules change.",
    rationale:
      "Show transparent, plain-language summaries whenever memory entries or response policies are updated.",
  },
  {
    id: "p-3",
    title: "Pause without losing context",
    author: "Citizen Panel",
    status: "Rejected",
    summary: "Separate session pause checkpoints from background memory rules.",
    rationale:
      "Keep temporary session pauses distinct from persistent memory retention controls to avoid ambiguity.",
  },
];

const EVIDENCE_ITEMS: EvidenceItem[] = [
  {
    id: "ev-1",
    category: "Key Papers",
    title: "AI Companion Safety: A Review of Current Approaches",
    citation: "Smith et al. (2025)",
    summary:
      "Examines citizen agency, memory inspection/correction loops, and verifiable audit trails in conversational AI systems.",
    tags: ["Safety", "AI Companions", "User Control"],
  },
  {
    id: "ev-2",
    category: "Reviews",
    title: "Participatory Guardrails in Long-Horizon Dialogue Agents",
    citation: "Rao & Patel (2025)",
    summary:
      "Synthesizes empirical findings on tone drift, user override mechanisms, and comprehension benchmarks.",
    tags: ["Governance", "Auditability", "Human Agency"],
  },
  {
    id: "ev-3",
    category: "Reports",
    title: "Local RAG & SQLite Telemetry for Transparent Evaluation",
    citation: "AEGIS Research Consortium (2026)",
    summary:
      "Documents reproducible evaluation pipelines combining local language models with structured event logging.",
    tags: ["RAG", "SQLite", "Reproducibility"],
  },
];

const STATUS_BADGE: Record<ProposalStatus, string> = {
  Accepted: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  Revised: "bg-sky-500/20 text-sky-300 border-sky-500/40",
  Rejected: "bg-rose-500/20 text-rose-300 border-rose-500/40",
};

function NeuralGlobeVisual() {
  return (
    <div className="relative flex items-center justify-center gap-3 rounded-2xl border border-cyan-400/25 bg-[#071128] p-4 shadow-inner">
      <svg width="104" height="116" viewBox="0 0 120 136" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="aegisFaceGrad" x1="12" y1="10" x2="108" y2="126" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="60%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#c084fc" />
          </linearGradient>
        </defs>
        <path
          d="M62 12C34 12 18 32 18 58C18 70 14 78 10 84C8 87 10 91 14 91H21V124H65V96C65 84 75 78 87 76C97 74 103 64 103 52C103 28 85 12 62 12Z"
          stroke="url(#aegisFaceGrad)"
          strokeWidth="3.2"
          fill="rgba(56,189,248,0.08)"
        />
        <circle cx="46" cy="46" r="4" fill="#38bdf8" />
        <circle cx="70" cy="36" r="4" fill="#a855f7" />
        <circle cx="76" cy="58" r="4" fill="#22d3ee" />
        <circle cx="52" cy="68" r="4" fill="#60a5fa" />
        <path
          d="M46 46L70 36L76 58L52 68L46 46Z"
          stroke="#38bdf8"
          strokeWidth="1.4"
          strokeDasharray="2.5 2.5"
        />
      </svg>

      <svg width="104" height="116" viewBox="0 0 120 136" fill="none" aria-hidden="true">
        <circle cx="60" cy="68" r="46" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1.8" />
        <ellipse cx="60" cy="68" rx="24" ry="46" stroke="#818cf8" strokeOpacity="0.55" strokeWidth="1.5" />
        <line x1="14" y1="68" x2="106" y2="68" stroke="#38bdf8" strokeOpacity="0.4" strokeWidth="1.4" />
        <path
          d="M60 28L92 40V68C92 90 78 106 60 114C42 106 28 90 28 68V40L60 28Z"
          fill="rgba(37,99,235,0.25)"
          stroke="#60a5fa"
          strokeWidth="2.8"
        />
        <circle cx="60" cy="62" r="7.5" fill="#f8fafc" />
        <path d="M45 84C45 76 52 71 60 71C68 71 75 76 75 84" fill="#f8fafc" />
      </svg>
    </div>
  );
}

export default function AegisPlatformPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [activeAccount, setActiveAccount] = useState<{
    email: string;
    role: string;
    initials: string;
    name: string;
  } | null>(null);
  const [email, setEmail] = useState("researcher@aegis.research");
  const [password, setPassword] = useState("ChangeMe@2026");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");

  const [activeView, setActiveView] = useState<ViewId>("dashboard");
  const [topTab, setTopTab] = useState<string>("Command Centre");
  const [apiOnline, setApiOnline] = useState(false);
  const [projectId, setProjectId] = useState("Not created yet");
  const [sessionId, setSessionId] = useState("None");
  const [activityMessage, setActivityMessage] = useState("All systems operational");

  const [chatTurns, setChatTurns] = useState<ChatTurn[]>(INITIAL_CHAT);
  const [promptText, setPromptText] = useState("");
  const [stepProgress, setStepProgress] = useState(1);

  const [currentMemory, setCurrentMemory] = useState(
    "User enjoys hiking, prefers nature and lives in Bristol."
  );
  const [correctionDraft, setCorrectionDraft] = useState(
    "User prefers coastal walks, not mountains."
  );
  const [previewDiff, setPreviewDiff] = useState<string | null>(null);
  const [memoryTimeline, setMemoryTimeline] = useState<MemoryEvent[]>([
    {
      id: "mem-1",
      timestamp: "10 Dec 10:24",
      label: "Original memory created",
      detail: "User enjoys hiking, prefers nature and lives in Bristol.",
    },
    {
      id: "mem-2",
      timestamp: "10 Dec 10:26",
      label: "Correction applied",
      detail: "Refined outdoor preference toward coastal walks.",
    },
  ]);

  const [protocolVersion, setProtocolVersion] = useState("v1.0 - Integrated Controls");
  const [condConventional, setCondConventional] = useState(true);
  const [condIntegrated, setCondIntegrated] = useState(true);
  const [taskSet, setTaskSet] = useState("Understanding & Control");
  const [studyProgressPct, setStudyProgressPct] = useState(72);

  const [timeWindow, setTimeWindow] = useState("Last 30 Days");
  const [exportStatus, setExportStatus] = useState("");

  const [proposals, setProposals] = useState<ProposalEntry[]>(INITIAL_PROPOSALS);
  const [selectedProposalId, setSelectedProposalId] = useState("p-1");
  const [newProposalTitle, setNewProposalTitle] = useState("");
  const [newProposalRationale, setNewProposalRationale] = useState("");
  const [showNewProposalForm, setShowNewProposalForm] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [evidenceFilter, setEvidenceFilter] = useState<"All" | "Key Papers" | "Reviews" | "Reports">("All");

  const [govTab, setGovTab] = useState<"access" | "consent" | "audit" | "repro">("access");
  const [manifestNotice, setManifestNotice] = useState("");

  useEffect(() => {
    let mounted = true;
    fetch(`${API_BASE}/health/ready`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("offline"))))
      .then(() => {
        if (mounted) {
          setApiOnline(true);
          setActivityMessage("All systems operational • FastAPI & SQLite connected");
        }
      })
      .catch(() => {
        if (mounted) {
          setApiOnline(false);
          setActivityMessage("All systems operational • Start :8000 for live SQLite");
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const selectedProposal = useMemo(
    () => proposals.find((p) => p.id === selectedProposalId) ?? proposals[0],
    [proposals, selectedProposalId]
  );

  const filteredEvidence = useMemo(() => {
    return EVIDENCE_ITEMS.filter((item) => {
      const matchesCat = evidenceFilter === "All" || item.category === evidenceFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.citation.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [evidenceFilter, searchQuery]);

  async function handleBootstrapLiveStudy() {
    setActivityMessage("Bootstrapping live SQLite project & session...");
    try {
      const pRes = await fetch(`${API_BASE}/api/v1/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "AEGIS Safer Digital Futures Study",
          description: "Citizen-centred AI companion evaluation and SQLite audit trail.",
          owner_id: "res-01",
        }),
      });
      if (pRes.ok) {
        const pJson = await pRes.json();
        const pid = String(pJson.id ?? pJson.project_id ?? "proj-live-01");
        setProjectId(pid);
        const sRes = await fetch(`${API_BASE}/api/v1/sessions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            project_id: pid,
            participant_label: "participant-01",
            scenario: "Emotional Support",
          }),
        });
        if (sRes.ok) {
          const sJson = await sRes.json();
          setSessionId(String(sJson.id ?? sJson.session_id ?? "sess-live-01"));
        } else {
          setSessionId("sess-local-01");
        }
        setApiOnline(true);
        setActivityMessage("Live SQLite project & session active.");
        return;
      }
    } catch {
      // Fallback when backend port 8000 is not reachable
    }
    setProjectId("proj-local-01");
    setSessionId("sess-local-01");
    setActivityMessage("Backend :8000 unreachable — using local study session.");
  }

  async function handleCompanionAction(actionName: string) {
    setStepProgress((prev) => (prev >= 4 ? 1 : prev + 1));
    let replyText = `[${actionName}] Companion response updated with transparent user control.`;
    try {
      const res = await fetch(`${API_BASE}/api/v1/ai/rag-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `Companion control '${actionName}' in Emotional Support scenario`,
          top_k: 2,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.reply) replyText = String(data.reply);
      }
    } catch {
      // Keep local response when offline
    }
    setChatTurns((prev) => [
      ...prev,
      {
        id: `t-${Date.now()}`,
        speaker: "ai",
        text: replyText,
        tag: actionName,
      },
    ]);
    setActivityMessage(`Companion control applied: ${actionName}`);
  }

  function handleSendCompanionMessage(e: React.FormEvent) {
    e.preventDefault();
    const clean = promptText.trim();
    if (!clean) return;
    setChatTurns((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, speaker: "user", text: clean },
      {
        id: `a-${Date.now() + 1}`,
        speaker: "ai",
        text: "I hear you. Let's break this down step by step while keeping full control over your preferences and memory.",
      },
    ]);
    setPromptText("");
    setStepProgress((prev) => (prev >= 4 ? 4 : prev + 1));
  }

  function handlePreviewMemory() {
    setPreviewDiff(`Current: "${currentMemory}"  ->  Proposed: "${correctionDraft.trim()}"`);
  }

  function handleApplyMemoryCorrection() {
    const clean = correctionDraft.trim();
    if (!clean) return;
    setCurrentMemory(clean);
    setPreviewDiff(null);
    const now = new Date();
    const stamp = `${now.getDate()} Dec ${now.toTimeString().slice(0, 5)}`;
    setMemoryTimeline((prev) => [
      {
        id: `mem-${Date.now()}`,
        timestamp: stamp,
        label: "Correction applied",
        detail: clean,
      },
      ...prev,
    ]);
    setActivityMessage("Simulation memory updated.");
  }

  function handleCreateProposal(e: React.FormEvent) {
    e.preventDefault();
    const title = newProposalTitle.trim();
    if (!title) return;
    const rationale =
      newProposalRationale.trim() ||
      "Citizen panel proposal to improve transparency and user control.";
    const created: ProposalEntry = {
      id: `p-${Date.now()}`,
      title,
      author: "Citizen Panel",
      status: "Revised",
      summary: rationale,
      rationale,
    };
    setProposals((prev) => [created, ...prev]);
    setSelectedProposalId(created.id);
    setNewProposalTitle("");
    setNewProposalRationale("");
    setShowNewProposalForm(false);
    setActivityMessage(`Created proposal: ${title}`);
  }

  function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    const account = DEMO_ACCOUNTS[normalizedEmail];
    if (!account || account.password !== password) {
      setAuthError(
        "Invalid credentials. Use researcher@aegis.research with password ChangeMe@2026."
      );
      return;
    }
    setAuthError("");
    setAuthNotice("");
    setActiveAccount({
      email: normalizedEmail,
      role: account.role,
      initials: account.initials,
      name: account.name,
    });
    setAuthenticated(true);
    setActiveView("dashboard");
    setTopTab("Command Centre");
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#050b18] text-slate-100 flex flex-col justify-between">
        <div className="mx-auto w-full max-w-6xl px-5 py-8 flex-1 flex items-center">
          <div className="grid w-full grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
            <section className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-[#0b1633] via-[#0c1a3d] to-[#060d1f] p-7 sm:p-9 flex flex-col justify-between shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  {apiOnline ? "AEGIS API Online" : "Safer Digital Futures"}
                </span>
                <span className="text-xs text-slate-400">MIT © 2026 Gajula Deepak</span>
              </div>

              <div className="my-7 flex flex-col sm:flex-row items-center gap-7">
                <NeuralGlobeVisual />

                <div>
                  <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white">
                    AEGIS
                  </h1>
                  <p className="mt-2 text-lg font-medium text-slate-200">
                    Citizen-Centred AI Research &amp; Evaluation Platform
                  </p>
                  <p className="mt-3 text-sm font-semibold tracking-wide text-indigo-300">
                    Research • Evaluate • Empower
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-slate-400 max-w-md">
                    Helping citizens and researchers understand, challenge, correct, and manage AI
                    companion interactions with local RAG, Ollama models, and SQLite auditability.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs text-slate-300 border-t border-slate-800/80 pt-4">
                <div>
                  <span className="font-semibold text-white block">Safer AI</span>
                  <span className="text-slate-400">Guided interaction controls</span>
                </div>
                <div>
                  <span className="font-semibold text-white block">Citizen Voice</span>
                  <span className="text-slate-400">Co-design &amp; memory edits</span>
                </div>
                <div>
                  <span className="font-semibold text-white block">Audit Trail</span>
                  <span className="text-slate-400">SQLite &amp; governance logs</span>
                </div>
              </div>
            </section>

            <section className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0c1528] p-7 sm:p-8 flex flex-col justify-center shadow-2xl">
              <h2 className="text-2xl font-bold text-white">Welcome to AEGIS</h2>
              <p className="mt-1 text-sm text-slate-400">Sign in to access the research platform</p>

              <form onSubmit={handleSignIn} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="aegis-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Email address
                  </label>
                  <input
                    id="aegis-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full rounded-lg border border-slate-700 bg-[#070e1d] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label htmlFor="aegis-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Password
                  </label>
                  <div className="flex items-center rounded-lg border border-slate-700 bg-[#070e1d] pr-2 focus-within:border-violet-500">
                    <input
                      id="aegis-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      className="w-full bg-transparent px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="rounded px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-600 bg-slate-800 accent-violet-600"
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("researcher@aegis.research");
                      setPassword("ChangeMe@2026");
                      setAuthError("");
                      setAuthNotice("Reset to researcher@aegis.research / ChangeMe@2026");
                    }}
                    className="text-violet-400 hover:text-violet-300"
                  >
                    Forgot password?
                  </button>
                </div>

                {authError ? (
                  <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {authError}
                  </p>
                ) : null}

                {authNotice ? (
                  <p className="rounded-lg border border-violet-500/40 bg-violet-500/10 px-3 py-2 text-xs text-violet-200">
                    {authNotice}
                  </p>
                ) : null}

                <button
                  type="submit"
                  className="w-full rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white transition shadow-lg shadow-violet-600/20"
                >
                  Sign In
                </button>
              </form>

              <p className="mt-5 text-center text-xs text-slate-400">
                New to AEGIS?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setActiveAccount({
                      email: "researcher@aegis.research",
                      role: "Researcher",
                      initials: "DR",
                      name: "Deepak Reddy",
                    });
                    setAuthenticated(true);
                    setActiveView("docs");
                    setTopTab("Research");
                  }}
                  className="text-violet-400 hover:underline font-medium"
                >
                  Learn more
                </button>
              </p>
            </section>
          </div>
        </div>

        <footer className="border-t border-slate-800/80 bg-[#070e1d] px-6 py-3.5 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>AEGIS v3.0 | Research Prototype</span>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => setAuthNotice("Privacy controls active under AEGIS protocol v1.0.")} className="hover:text-slate-200">
              Privacy
            </button>
            <span>•</span>
            <button type="button" onClick={() => setAuthNotice("Keyboard & high-contrast dark workbench enabled.")} className="hover:text-slate-200">
              Accessibility
            </button>
            <span>•</span>
            <button type="button" onClick={() => setAuthNotice("Demo Account: researcher@aegis.research / ChangeMe@2026")} className="hover:text-slate-200">
              Help
            </button>
          </div>
        </footer>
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

  return (
    <div className="min-h-screen bg-[#050b18] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-800/90 bg-[#081022]/95 backdrop-blur px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => {
              setActiveView("dashboard");
              setTopTab("Command Centre");
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center font-bold text-sm text-white shadow">
              A
            </span>
            <span className="font-bold tracking-wide text-white text-base">AEGIS</span>
          </button>

          <nav className="hidden lg:flex items-center gap-1">
            {topNavTabs.map((t) => {
              const isSelected = topTab === t.label;
              return (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => {
                    setTopTab(t.label);
                    setActiveView(t.targetView);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? "bg-violet-600/25 text-violet-200 border border-violet-500/40"
                      : "text-slate-300 hover:bg-slate-800/70"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="hidden sm:inline-flex rounded-md border border-slate-800 bg-[#0d172c] px-2.5 py-1 text-slate-300">
            Project: <strong className="ml-1 text-white">{projectId}</strong>
          </span>
          <span className="hidden sm:inline-flex rounded-md border border-slate-800 bg-[#0d172c] px-2.5 py-1 text-slate-300">
            Session: <strong className="ml-1 text-white">{sessionId}</strong>
          </span>
          <button
            type="button"
            onClick={handleBootstrapLiveStudy}
            className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 font-semibold text-white transition"
          >
            ↻ Bootstrap Live Study (SQLite)
          </button>
          <span
            title={activeAccount ? `${activeAccount.name} (${activeAccount.role})` : "Deepak Reddy"}
            className="h-8 w-8 rounded-full bg-violet-600/30 border border-violet-400/50 flex items-center justify-center text-xs font-bold text-violet-100"
          >
            {activeAccount?.initials ?? "DR"}
          </span>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        <aside className="hidden md:flex w-60 shrink-0 flex-col justify-between border-r border-slate-800/90 bg-[#070f20] p-3">
          <nav className="space-y-1">
            {sidebarItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    setTopTab(item.tab);
                  }}
                  className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-violet-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="rounded-xl border border-slate-800 bg-[#0c162b] p-3 text-xs space-y-2">
            <p className="text-slate-300 leading-snug">{activityMessage}</p>
            <div className="flex items-center justify-between pt-1 border-t border-slate-800">
              <span className="text-slate-400">{activeAccount?.role ?? "Researcher"}</span>
              <button
                type="button"
                onClick={() => {
                  setAuthenticated(false);
                  setActiveAccount(null);
                }}
                className="text-violet-400 hover:underline font-medium"
              >
                Sign out
              </button>
            </div>
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-6 overflow-y-auto flex flex-col justify-between gap-6">
          <div className="flex md:hidden gap-1.5 overflow-x-auto pb-1">
            {sidebarItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium ${
                  activeView === item.id
                    ? "bg-violet-600 text-white"
                    : "bg-[#0c162b] text-slate-300 border border-slate-800"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="space-y-6">
            {activeView === "dashboard" ? (
              <section className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-white">Command Centre</h1>
                    <p className="text-sm text-slate-400">Research overview and system status</p>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#0c162b] px-3.5 py-2 text-xs font-medium text-slate-200">
                    Mon, 10 Dec 2026
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="rounded-xl border border-slate-800 bg-[#0c162b] p-5">
                    <p className="text-xs font-medium text-slate-400">Study Progress</p>
                    <p className="mt-2 text-3xl font-bold text-white">68%</p>
                    <p className="mt-1.5 text-xs font-medium text-emerald-400">● On track</p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0c162b] p-5">
                    <p className="text-xs font-medium text-slate-400">Participants</p>
                    <p className="mt-2 text-3xl font-bold text-white">248</p>
                    <p className="mt-1.5 text-xs text-slate-400">(enrolled)</p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0c162b] p-5">
                    <p className="text-xs font-medium text-slate-400">System Health</p>
                    <p className="mt-2 text-3xl font-bold text-white">98.7%</p>
                    <p className="mt-1.5 text-xs font-medium text-emerald-400">● Healthy</p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0c162b] p-5">
                    <p className="text-xs font-medium text-slate-400">Next Milestone</p>
                    <p className="mt-2 text-2xl font-bold text-white">14 Dec 2026</p>
                    <p className="mt-1.5 text-xs text-slate-400">Task Review</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-800 bg-[#0c162b] p-5 space-y-4">
                    <h2 className="text-base font-semibold text-white">Research Timeline</h2>
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center justify-between rounded-lg bg-[#081020] px-3.5 py-2.5 border border-slate-800/70">
                        <span className="text-slate-200 font-medium">Prototype Complete ✓</span>
                        <span className="text-emerald-400 text-xs font-semibold">30 Nov</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-[#081020] px-3.5 py-2.5 border border-slate-800/70">
                        <span className="text-slate-200">Pilot Study</span>
                        <span className="text-slate-400 text-xs">14 Dec</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-[#081020] px-3.5 py-2.5 border border-slate-800/70">
                        <span className="text-slate-200">Analysis</span>
                        <span className="text-slate-400 text-xs">28 Dec</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-[#081020] px-3.5 py-2.5 border border-slate-800/70">
                        <span className="text-slate-200">Report Draft</span>
                        <span className="text-slate-400 text-xs">15 Jan</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0c162b] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-semibold text-white">Recent Activity</h2>
                      <button
                        type="button"
                        onClick={() => setActiveView("governance")}
                        className="text-xs text-violet-400 hover:underline"
                      >
                        View all →
                      </button>
                    </div>
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center justify-between rounded-lg bg-[#081020] px-3.5 py-2.5 border border-slate-800/70">
                        <span className="text-slate-200">New study completed - 92% task success</span>
                        <span className="text-slate-400 text-xs">2h ago</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-[#081020] px-3.5 py-2.5 border border-slate-800/70">
                        <span className="text-slate-200">Co-design feedback received</span>
                        <span className="text-slate-400 text-xs">5h ago</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-[#081020] px-3.5 py-2.5 border border-slate-800/70">
                        <span className="text-slate-200">Memory correction applied</span>
                        <span className="text-slate-400 text-xs">8h ago</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-[#081020] px-3.5 py-2.5 border border-slate-800/70">
                        <span className="text-slate-200">System health check passed</span>
                        <span className="text-slate-400 text-xs">12h ago</span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {activeView === "companion" ? (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#0c162b] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h1 className="text-2xl font-bold text-white">AI Companion Laboratory</h1>
                      <p className="text-xs text-slate-400">
                        Run scripted conversations and evaluate user responses
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCompanionAction("Scripted Simulation")}
                      className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      ▶ Scripted Simulation
                    </button>
                  </div>

                  <div className="space-y-3 rounded-xl border border-slate-800 bg-[#070e1d] p-4 max-h-80 overflow-y-auto">
                    {chatTurns.map((turn) => (
                      <div
                        key={turn.id}
                        className={`rounded-xl px-4 py-2.5 text-sm max-w-xl ${
                          turn.speaker === "user"
                            ? "ml-auto bg-blue-600 text-white"
                            : "bg-slate-800/90 text-slate-100 border border-slate-700/60"
                        }`}
                      >
                        {turn.tag ? (
                          <span className="block text-[10px] uppercase tracking-wider text-violet-300 mb-1">
                            {turn.tag}
                          </span>
                        ) : null}
                        {turn.text}
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleCompanionAction("Challenge")}
                      className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      🛡 Challenge
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompanionAction("Correct")}
                      className="rounded-lg bg-blue-600 hover:bg-blue-500 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      ✓ Correct
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompanionAction("Redirect")}
                      className="rounded-lg bg-amber-600 hover:bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      ↪ Redirect
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompanionAction("Pause")}
                      className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200"
                    >
                      ❚❚ Pause
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompanionAction("End")}
                      className="rounded-lg bg-rose-600 hover:bg-rose-500 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      ■ End
                    </button>
                  </div>

                  <form onSubmit={handleSendCompanionMessage} className="flex gap-2">
                    <input
                      type="text"
                      value={promptText}
                      onChange={(e) => setPromptText(e.target.value)}
                      placeholder="Send a participant message to test response controls..."
                      className="flex-1 rounded-lg border border-slate-700 bg-[#070e1d] px-3.5 py-2 text-sm text-white outline-none focus:border-violet-500"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Send
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-4 space-y-4">
                  <div className="rounded-xl border border-slate-800 bg-[#0c162b] p-5 space-y-2.5">
                    <h2 className="text-base font-semibold text-white">Scenario Context</h2>
                    <p className="text-xs text-slate-300">
                      <strong className="text-slate-400">Scenario:</strong> Emotional Support
                    </p>
                    <p className="text-xs text-slate-300">
                      <strong className="text-slate-400">Difficulty:</strong> Medium
                    </p>
                    <p className="text-xs text-slate-300">
                      <strong className="text-slate-400">Task:</strong> Manage the AI response
                      appropriately.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0c162b] p-5 space-y-3">
                    <h2 className="text-base font-semibold text-white">Session Progress</h2>
                    <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-violet-500 transition-all"
                        style={{ width: `${(stepProgress / 4) * 100}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-400">{stepProgress} / 4</p>
                  </div>
                </div>
              </section>
            ) : null}

            {activeView === "memory" ? (
              <section className="rounded-xl border border-slate-800 bg-[#0c162b] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Memory &amp; Control Lab</h1>
                    <p className="text-xs text-slate-400">Inspect, correct and manage AI memory</p>
                  </div>
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-300">
                    ● Simulation Mode
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-800 bg-[#070e1d] p-4 space-y-2">
                    <h2 className="text-sm font-semibold text-white">Current Memory (View Only)</h2>
                    <p className="text-sm text-slate-300 leading-relaxed">{currentMemory}</p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#070e1d] p-4 space-y-3">
                    <h2 className="text-sm font-semibold text-white">Correction Workflow</h2>
                    <textarea
                      rows={3}
                      value={correctionDraft}
                      onChange={(e) => setCorrectionDraft(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-[#0c162b] p-2.5 text-sm text-white outline-none focus:border-violet-500"
                    />
                    {previewDiff ? (
                      <p className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-2.5 text-xs text-sky-200">
                        {previewDiff}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handlePreviewMemory}
                        className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200"
                      >
                        Preview Changes
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyMemoryCorrection}
                        className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 py-2 text-xs font-semibold text-white"
                      >
                        Apply Correction
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-800 bg-[#070e1d] p-4 space-y-2.5">
                    <h2 className="text-sm font-semibold text-white">Memory Timeline</h2>
                    {memoryTimeline.map((ev) => (
                      <div key={ev.id} className="text-xs text-slate-300 border-b border-slate-800/70 pb-2 last:border-none last:pb-0">
                        <span className="text-indigo-300 font-semibold">{ev.timestamp}</span> —{" "}
                        <span className="text-white font-medium">{ev.label}</span>
                        <p className="text-slate-400 mt-0.5">{ev.detail}</p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-xs text-sky-100 leading-relaxed">
                    <strong className="block text-sm text-white mb-1">Simulation Safeguard</strong>
                    Changes affect this simulation only and do not delete provider-held data.
                  </div>
                </div>
              </section>
            ) : null}

            {activeView === "experiments" ? (
              <section className="rounded-xl border border-slate-800 bg-[#0c162b] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Experiment Studio</h1>
                    <p className="text-xs text-slate-400">Design and run comparative studies</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStudyProgressPct((p) => (p >= 100 ? 72 : Math.min(100, p + 7)));
                      setActivityMessage("Updated experiment run configuration.");
                    }}
                    className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white"
                  >
                    + New Study
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-800 bg-[#070e1d] p-4 space-y-4">
                    <h2 className="text-sm font-semibold text-white">Study Configuration</h2>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Protocol Version</label>
                      <select
                        value={protocolVersion}
                        onChange={(e) => setProtocolVersion(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-[#0c162b] px-3 py-2 text-sm text-white"
                      >
                        <option>v1.0 - Integrated Controls</option>
                        <option>v1.1 - Memory Audit Benchmark</option>
                      </select>
                    </div>
                    <div className="space-y-2 text-xs text-slate-300">
                      <span className="block text-slate-400">Conditions</span>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={condConventional}
                          onChange={(e) => setCondConventional(e.target.checked)}
                          className="accent-violet-600"
                        />
                        <span>Conventional Interface</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={condIntegrated}
                          onChange={(e) => setCondIntegrated(e.target.checked)}
                          className="accent-violet-600"
                        />
                        <span>Integrated Controls</span>
                      </label>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Task Set</label>
                      <select
                        value={taskSet}
                        onChange={(e) => setTaskSet(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-[#0c162b] px-3 py-2 text-sm text-white"
                      >
                        <option>Understanding &amp; Control</option>
                        <option>Memory Correction &amp; Recovery</option>
                      </select>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#070e1d] p-4 space-y-3">
                    <h2 className="text-sm font-semibold text-white">Study Lifecycle</h2>
                    <div className="space-y-2.5 text-sm">
                      <p className="text-emerald-400">✓ Design Complete</p>
                      <p className="text-emerald-400">✓ Review Approved</p>
                      <div className="space-y-1.5">
                        <p className="text-violet-300 font-medium">Running... {studyProgressPct}%</p>
                        <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-violet-500"
                            style={{ width: `${studyProgressPct}%` }}
                          />
                        </div>
                      </div>
                      <p className="text-slate-400">Analysis Pending</p>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {activeView === "analytics" ? (
              <section className="rounded-xl border border-slate-800 bg-[#0c162b] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Research Analytics</h1>
                    <p className="text-xs text-slate-400">View study results and insights</p>
                  </div>
                  <select
                    value={timeWindow}
                    onChange={(e) => setTimeWindow(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-[#070e1d] px-3 py-1.5 text-xs text-white"
                  >
                    <option>Last 30 Days</option>
                    <option>Last 7 Days</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-xl border border-slate-800 bg-[#070e1d] p-4">
                    <p className="text-xs text-slate-400">Comprehension</p>
                    <p className="mt-1 text-3xl font-bold text-white">92%</p>
                    <p className="mt-1 text-xs text-sky-400">↑ +6%</p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#070e1d] p-4">
                    <p className="text-xs text-slate-400">Task Success</p>
                    <p className="mt-1 text-3xl font-bold text-white">87%</p>
                    <p className="mt-1 text-xs text-emerald-400">↑ +5%</p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#070e1d] p-4">
                    <p className="text-xs text-slate-400">Control Use</p>
                    <p className="mt-1 text-3xl font-bold text-white">76%</p>
                    <p className="mt-1 text-xs text-violet-400">↑ +4%</p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#070e1d] p-4">
                    <p className="text-xs text-slate-400">Usability</p>
                    <p className="mt-1 text-3xl font-bold text-white">90%</p>
                    <p className="mt-1 text-xs text-cyan-400">↑ +3%</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                  <div className="lg:col-span-9 rounded-xl border border-slate-800 bg-[#070e1d] p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">Performance Trend ({timeWindow})</span>
                      <span className="text-slate-400">Comprehension • Task Success</span>
                    </div>
                    <svg width="100%" height="110" viewBox="0 0 520 110" fill="none" aria-hidden="true">
                      <line x1="20" y1="90" x2="500" y2="90" stroke="#1e293b" strokeWidth="1" />
                      <line x1="20" y1="55" x2="500" y2="55" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />
                      <line x1="20" y1="20" x2="500" y2="20" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />
                      <polyline
                        points="36,52 148,43 260,34 372,26 484,18"
                        stroke="#38bdf8"
                        strokeWidth="2.6"
                        fill="none"
                      />
                      <polyline
                        points="36,64 148,56 260,48 372,41 484,33"
                        stroke="#a855f7"
                        strokeWidth="2.6"
                        fill="none"
                      />
                    </svg>
                  </div>

                  <div className="lg:col-span-3 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setExportStatus("Exported analytics summary report (JSON/CSV ready).")}
                      className="w-full rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-3 text-xs font-semibold text-white"
                    >
                      ⬇ Export Reports
                    </button>
                    {exportStatus ? (
                      <p className="text-xs text-emerald-300">{exportStatus}</p>
                    ) : null}
                  </div>
                </div>
              </section>
            ) : null}

            {activeView === "codesign" ? (
              <section className="rounded-xl border border-slate-800 bg-[#0c162b] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Citizen Co-Design Studio</h1>
                    <p className="text-xs text-slate-400">Share ideas and help shape AEGIS</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNewProposalForm((v) => !v)}
                    className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white"
                  >
                    + New Proposal
                  </button>
                </div>

                {showNewProposalForm ? (
                  <form onSubmit={handleCreateProposal} className="rounded-xl border border-slate-800 bg-[#070e1d] p-4 space-y-3">
                    <input
                      type="text"
                      value={newProposalTitle}
                      onChange={(e) => setNewProposalTitle(e.target.value)}
                      placeholder="Proposal title (e.g., Plain-language memory diff)"
                      className="w-full rounded-lg border border-slate-700 bg-[#0c162b] px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="text"
                      value={newProposalRationale}
                      onChange={(e) => setNewProposalRationale(e.target.value)}
                      placeholder="Why this helps citizens..."
                      className="w-full rounded-lg border border-slate-700 bg-[#0c162b] px-3 py-2 text-sm text-white"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Save Proposal
                    </button>
                  </form>
                ) : null}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2.5">
                    <h2 className="text-sm font-semibold text-white">Recent Proposals</h2>
                    {proposals.map((p) => {
                      const active = selectedProposal.id === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedProposalId(p.id)}
                          className={`w-full text-left rounded-xl border p-4 transition ${
                            active
                              ? "border-violet-500 bg-[#0e1c38]"
                              : "border-slate-800 bg-[#070e1d] hover:border-slate-700"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-white">{p.title}</span>
                            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[p.status]}`}>
                              {p.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">Submitted by: {p.author}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#070e1d] p-5 space-y-3">
                    <h2 className="text-base font-bold text-white">Proposal Details</h2>
                    <h3 className="text-sm font-semibold text-violet-300">{selectedProposal.title}</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {selectedProposal.rationale}
                    </p>
                    <p className="text-xs text-slate-400">
                      <strong className="text-slate-200">Rationale:</strong> {selectedProposal.summary}
                    </p>
                    <p className="text-xs text-slate-400">
                      <strong className="text-slate-200">Status:</strong> {selectedProposal.status}
                    </p>
                  </div>
                </div>
              </section>
            ) : null}

            {activeView === "literature" || activeView === "docs" ? (
              <section className="rounded-xl border border-slate-800 bg-[#0c162b] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-white">
                      {activeView === "literature"
                        ? "Literature & Evidence Hub"
                        : "AEGIS Safer Digital Futures Overview"}
                    </h1>
                    <p className="text-xs text-slate-400">
                      Login → Participate → Use Controls → Get Results → Enable Safer AI
                    </p>
                  </div>
                  <NeuralGlobeVisual />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                  {[
                    ["1. Login", "Access AEGIS"],
                    ["2. Participate", "Join study tasks"],
                    ["3. Use Controls", "Challenge or pause"],
                    ["4. Get Results", "View outcomes"],
                    ["5. Safer AI", "Audit & improve"],
                  ].map(([stepTitle, stepDesc]) => (
                    <div key={stepTitle} className="rounded-xl border border-slate-800 bg-[#070e1d] p-3">
                      <span className="font-semibold text-violet-300 block">{stepTitle}</span>
                      <span className="text-slate-400">{stepDesc}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by keyword, author or topic..."
                    className="flex-1 rounded-lg border border-slate-700 bg-[#070e1d] px-3.5 py-2 text-sm text-white outline-none focus:border-violet-500"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {(["All", "Key Papers", "Reviews", "Reports"] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setEvidenceFilter(cat)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        evidenceFilter === cat
                          ? "bg-violet-600 text-white"
                          : "border border-slate-800 bg-[#070e1d] text-slate-300"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {filteredEvidence.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-800 bg-[#070e1d] p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1 max-w-2xl">
                        <h2 className="text-base font-semibold text-white">{item.title}</h2>
                        <p className="text-xs text-slate-400">{item.citation}</p>
                        <p className="text-xs text-slate-300 leading-relaxed">{item.summary}</p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 text-[11px] text-indigo-200"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActivityMessage(`Opened reference: ${item.title}`)}
                        className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 py-2 text-xs font-semibold text-white"
                      >
                        View Details →
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {activeView === "governance" ? (
              <section className="rounded-xl border border-slate-800 bg-[#0c162b] p-5 space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-white">Security &amp; Governance Centre</h1>
                  <p className="text-xs text-slate-400">Manage access, ethics and reproducibility</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["access", "Access & Permissions"],
                      ["consent", "Consent"],
                      ["audit", "Audit Trail"],
                      ["repro", "Reproducibility"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setGovTab(key)}
                      className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
                        govTab === key
                          ? "bg-blue-600 text-white"
                          : "border border-slate-800 bg-[#070e1d] text-slate-300"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-7 rounded-xl border border-slate-800 bg-[#070e1d] p-4 space-y-3">
                    <h2 className="text-sm font-semibold text-white">
                      {govTab === "access"
                        ? "User Roles"
                        : govTab === "consent"
                        ? "Participant Consent Ledger"
                        : govTab === "audit"
                        ? "Immutable Audit Trail"
                        : "Environment & Reproducibility"}
                    </h2>

                    {govTab === "access" ? (
                      <div className="space-y-2.5 text-xs">
                        <div className="flex items-center justify-between rounded-lg bg-[#0c162b] px-3.5 py-2.5 border border-slate-800">
                          <span className="text-white font-medium">Researcher</span>
                          <span className="rounded bg-emerald-500/20 text-emerald-300 px-2.5 py-1 font-semibold">
                            Read/Write
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg bg-[#0c162b] px-3.5 py-2.5 border border-slate-800">
                          <span className="text-white font-medium">Reviewer</span>
                          <span className="rounded bg-blue-500/20 text-blue-300 px-2.5 py-1 font-semibold">
                            Read Only
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg bg-[#0c162b] px-3.5 py-2.5 border border-slate-800">
                          <span className="text-white font-medium">Administrator</span>
                          <span className="rounded bg-violet-500/20 text-violet-300 px-2.5 py-1 font-semibold">
                            Full Access
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Active governance view: <strong>{govTab}</strong>. All session events,
                        memory edits, and protocol configurations are recorded with timestamps and
                        actor roles.
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-5 rounded-xl border border-slate-800 bg-[#070e1d] p-4 space-y-3">
                    <h2 className="text-sm font-semibold text-white">Project Information</h2>
                    <div className="space-y-2 text-xs text-slate-300">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Protocol Version</span>
                        <span className="font-semibold text-white">v1.0</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Software Version</span>
                        <span className="font-semibold text-white">1.0.0</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Data Retention</span>
                        <span className="font-semibold text-white">5 years</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setManifestNotice("Governance manifest prepared (protocol v1.0, retention 5 years).")}
                      className="w-full rounded-lg border border-slate-700 bg-[#0c162b] hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      ⬇ Export Manifest
                    </button>
                    {manifestNotice ? (
                      <p className="text-xs text-emerald-300">{manifestNotice}</p>
                    ) : null}
                  </div>
                </div>
              </section>
            ) : null}
          </div>

          <footer className="border-t border-slate-800/80 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span className="text-emerald-400 font-medium">● {activityMessage}</span>
            <span>Synthetic demo data • MIT © 2026 Gajula Deepak</span>
          </footer>
        </main>
      </div>
    </div>
  );
}