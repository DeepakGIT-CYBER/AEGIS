"use client";

import React, { useEffect, useState } from "react";

type NavKey =
  | "dashboard"
  | "companion"
  | "memory"
  | "experiments"
  | "analytics"
  | "codesign"
  | "literature"
  | "docs"
  | "governance";

interface ProposalItem {
  id: string;
  title: string;
  submittedBy: string;
  status: "Accepted" | "Revised" | "Rejected";
  rationale: string;
}

const DEFAULT_API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

const INITIAL_PROPOSALS: ProposalItem[] = [
  {
    id: "prop-1",
    title: "More control over tone",
    submittedBy: "Citizen Panel",
    status: "Accepted",
    rationale:
      "Allow users to adjust the tone (e.g. supportive, direct, or neutral) of the AI companion.",
  },
  {
    id: "prop-2",
    title: "Cleaner explanation of changes",
    submittedBy: "Citizen Panel",
    status: "Revised",
    rationale:
      "Show concise before/after summaries whenever memory or persona rules are updated.",
  },
  {
    id: "prop-3",
    title: "Pause without losing context",
    submittedBy: "Citizen Panel",
    status: "Rejected",
    rationale:
      "Keep conversation checkpoints separate from live automated retention rules.",
  },
];

export default function AegisPage() {
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("researcher@aegis.research");
  const [password, setPassword] = useState("ChangeMe@2026");
  const [showPassword, setShowPassword] = useState(false);
  const [actorId, setActorId] = useState("res-01");
  const [role, setRole] = useState("researcher");
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState("");

  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">("checking");
  const [activeNav, setActiveNav] = useState<NavKey>("dashboard");
  const [projectId, setProjectId] = useState("Not created yet");
  const [sessionId, setSessionId] = useState("None");
  const [statusNotice, setStatusNotice] = useState("Ready");

  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<Array<{ sender: "ai" | "user"; text: string }>>([
    { sender: "ai", text: "Hello! I'm your AI companion. How are you doing today?" },
    { sender: "user", text: "I'm feeling a bit overwhelmed. Can you explain how to manage this?" },
    {
      sender: "ai",
      text: "Of course. You can try the controls below to adjust the conversation or get more guidance.",
    },
  ]);

  const [memoryText, setMemoryText] = useState(
    "User enjoys hiking, prefers nature and lives in Bristol."
  );
  const [correctionInput, setCorrectionInput] = useState(
    "User prefers coastal walks, not mountains."
  );
  const [memoryLog, setMemoryLog] = useState<string[]>([
    "10 Dec 10:24 — Original memory created",
    "10 Dec 10:26 — Correction applied",
  ]);

  const [protocolVersion, setProtocolVersion] = useState("v1.0 - Integrated Controls");
  const [taskSet, setTaskSet] = useState("Understanding & Control");
  const [proposals, setProposals] = useState<ProposalItem[]>(INITIAL_PROPOSALS);
  const [selectedProposalId, setSelectedProposalId] = useState("prop-1");
  const [newProposalTitle, setNewProposalTitle] = useState("");
  const [litQuery, setLitQuery] = useState("");
  const [govTab, setGovTab] = useState<"permissions" | "consent" | "audit" | "repro">(
    "permissions"
  );

  useEffect(() => {
    let active = true;
    fetch(`${DEFAULT_API_BASE}/health/ready`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("API unavailable"))))
      .then(() => {
        if (active) setApiStatus("online");
      })
      .catch(() => {
        if (active) setApiStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleBootstrapStudy() {
    setStatusNotice("Bootstrapping live study...");
    try {
      const pRes = await fetch(`${DEFAULT_API_BASE}/api/v1/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "AEGIS Companion Evaluation Study",
          description: "Citizen-centred evaluation of AI companion controls and auditability.",
          owner_id: actorId || "res-01",
        }),
      });
      if (pRes.ok) {
        const pData = await pRes.json();
        const createdProjectId = String(pData.id ?? pData.project_id ?? "proj-live-01");
        setProjectId(createdProjectId);
        const sRes = await fetch(`${DEFAULT_API_BASE}/api/v1/sessions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            project_id: createdProjectId,
            participant_label: "participant-01",
            scenario: "Emotional Support",
          }),
        });
        if (sRes.ok) {
          const sData = await sRes.json();
          setSessionId(String(sData.id ?? sData.session_id ?? "sess-live-01"));
        } else {
          setSessionId("sess-local-01");
        }
        setApiStatus("online");
        setStatusNotice("SQLite project & session bootstrapped.");
        return;
      }
    } catch {
      // Fall back to local research state when API is unreachable
    }
    setProjectId("proj-local-01");
    setSessionId("sess-local-01");
    setStatusNotice("Local study state initialized (connect FastAPI on :8000 for live SQLite).");
  }

  async function handleControlAction(actionLabel: string) {
    setMessages((prev) => [
      ...prev,
      { sender: "ai", text: `[${actionLabel}] Control applied to active companion session.` },
    ]);
    setStatusNotice(`Applied control: ${actionLabel}`);
    try {
      await fetch(`${DEFAULT_API_BASE}/api/v1/ai/rag-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `Apply ${actionLabel} guidance for emotional support response`,
          top_k: 2,
        }),
      });
    } catch {
      // Non-blocking fallback
    }
  }

  function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev,
      { sender: "user", text: trimmed },
      {
        sender: "ai",
        text: "Response logged with transparent boundary and control indicators.",
      },
    ]);
    setChatInput("");
  }

  function handleApplyCorrection() {
    const clean = correctionInput.trim();
    if (!clean) return;
    setMemoryText(clean);
    const stamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setMemoryLog((prev) => [`Today ${stamp} — Correction applied: ${clean}`, ...prev]);
    setStatusNotice("Memory correction applied in simulation.");
  }

  function handleAddProposal() {
    const title = newProposalTitle.trim();
    if (!title) return;
    const item: ProposalItem = {
      id: `prop-${Date.now()}`,
      title,
      submittedBy: `Citizen Panel (${actorId || "res-01"})`,
      status: "Revised",
      rationale: "Submitted during AEGIS co-design review session.",
    };
    setProposals((prev) => [item, ...prev]);
    setSelectedProposalId(item.id);
    setNewProposalTitle("");
    setStatusNotice(`Added co-design proposal: ${title}`);
  }

  function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setLoginError("Please enter both email address and password.");
      return;
    }
    setLoginError("");
    setSignedIn(true);
    setStatusNotice(`Signed in as ${email.trim()} (${role})`);
  }

  if (!signedIn) {
    return (
      <main className="min-h-screen bg-[#060d1c] text-slate-100 flex flex-col justify-between">
        <div className="mx-auto w-full max-w-6xl px-6 py-10 flex-1 flex items-center">
          <div className="grid w-full grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <section className="lg:col-span-7 rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-[#0b1630] via-[#0d1d3d] to-[#081124] p-8 shadow-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-200 mb-6">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {apiStatus === "online" ? "AEGIS API Online" : "AEGIS Research Workbench"}
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-8">
                <div className="flex items-center gap-4 shrink-0">
                  <svg
                    viewBox="0 0 120 140"
                    className="h-32 w-28 text-cyan-300"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M62 12C34 12 18 32 18 58C18 70 14 78 10 84C8 87 10 91 14 91H20V124H64V96C64 84 74 78 86 76C96 74 102 64 102 52C102 28 84 12 62 12Z"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      fill="rgba(56,189,248,0.08)"
                    />
                    <circle cx="52" cy="48" r="4" fill="#38bdf8" />
                    <circle cx="72" cy="42" r="4" fill="#a855f7" />
                    <circle cx="64" cy="66" r="4" fill="#22d3ee" />
                    <path
                      d="M52 48L72 42L64 66L44 74"
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                      strokeDasharray="2 2"
                    />
                  </svg>

                  <svg
                    viewBox="0 0 120 136"
                    className="h-32 w-28"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M60 10L104 26V64C104 94 85 116 60 126C35 116 16 94 16 64V26L60 10Z"
                      fill="rgba(37,99,235,0.22)"
                      stroke="#60a5fa"
                      strokeWidth="3.5"
                    />
                    <circle cx="60" cy="56" r="10" fill="#e2e8f0" />
                    <path d="M40 86C40 75 49 69 60 69C71 69 80 75 80 86" fill="#e2e8f0" />
                    <circle cx="38" cy="60" r="7" fill="#93c5fd" />
                    <circle cx="82" cy="60" r="7" fill="#93c5fd" />
                  </svg>
                </div>

                <div>
                  <h1 className="text-4xl font-bold tracking-tight text-white">AEGIS</h1>
                  <p className="mt-2 text-lg font-medium text-slate-200">
                    Citizen-Centred AI Research &amp; Evaluation Platform
                  </p>
                  <p className="mt-3 text-sm font-semibold tracking-wide text-indigo-300">
                    Research • Evaluate • Empower
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-slate-400">
                    Researching how adults can understand, challenge, correct and manage
                    problematic AI-companion interactions with RAG, local LLM/Ollama, and SQLite
                    auditability.
                  </p>
                </div>
              </div>
            </section>

            <section className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0d172c] p-7 shadow-xl">
              <h2 className="text-2xl font-semibold text-white">Welcome to AEGIS</h2>
              <p className="mt-1 text-sm text-slate-400">Sign in to access the research platform</p>

              <form onSubmit={handleSignIn} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Email address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-[#070f20] px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
                    placeholder="researcher@aegis.research"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Password
                  </label>
                  <div className="flex items-center rounded-lg border border-slate-700 bg-[#070f20] pr-2">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-transparent px-3.5 py-2.5 text-sm text-white outline-none"
                      placeholder="Enter password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="rounded px-2 py-1 text-xs text-slate-300 hover:bg-slate-800"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Actor ID
                    </label>
                    <input
                      type="text"
                      value={actorId}
                      onChange={(e) => setActorId(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-[#070f20] px-3 py-2 text-sm text-white outline-none focus:border-indigo-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Role</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-[#070f20] px-3 py-2 text-sm text-white outline-none focus:border-indigo-400"
                    >
                      <option value="researcher">researcher</option>
                      <option value="reviewer">reviewer</option>
                      <option value="administrator">administrator</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-slate-600 bg-slate-800"
                    />
                    <span>Remember me</span>
                  </label>
                  <span className="text-indigo-400">Demo: researcher@aegis.research</span>
                </div>

                {loginError ? (
                  <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                    {loginError}
                  </p>
                ) : null}

                <button
                  type="submit"
                  className="w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition"
                >
                  Sign In
                </button>
              </form>

              <p className="mt-5 text-center text-xs text-slate-400">
                New to AEGIS?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setSignedIn(true);
                    setActiveNav("docs");
                  }}
                  className="text-indigo-400 hover:underline"
                >
                  Learn more
                </button>
              </p>
            </section>
          </div>
        </div>

        <footer className="border-t border-slate-800/80 px-6 py-4 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>AEGIS v3.0 | Research Prototype</span>
          <span>Privacy • Accessibility • Help</span>
        </footer>
      </main>
    );
  }

  const selectedProposal =
    proposals.find((item) => item.id === selectedProposalId) || proposals[0];

  const navItems: Array<{ key: NavKey; label: string }> = [
    { key: "dashboard", label: "Dashboard" },
    { key: "companion", label: "Companion Lab" },
    { key: "memory", label: "Memory & Control" },
    { key: "experiments", label: "Experiment Studio" },
    { key: "analytics", label: "Analytics" },
    { key: "codesign", label: "Co-Design" },
    { key: "literature", label: "Literature" },
    { key: "docs", label: "Documentation" },
    { key: "governance", label: "Governance" },
  ];

  return (
    <div className="min-h-screen bg-[#060d1c] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-[#0a1326] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-sm text-white">
            A
          </div>
          <div>
            <span className="font-semibold text-white">AEGIS</span>
            <span className="ml-2 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] text-emerald-300">
              {apiStatus === "online" ? "API Ready" : "Local Workbench"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-md bg-slate-900 border border-slate-800 px-2.5 py-1 text-slate-300">
            Project: <strong className="text-white">{projectId}</strong>
          </span>
          <span className="rounded-md bg-slate-900 border border-slate-800 px-2.5 py-1 text-slate-300">
            Session: <strong className="text-white">{sessionId}</strong>
          </span>
          <button
            type="button"
            onClick={handleBootstrapStudy}
            className="rounded-md bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 font-medium text-white"
          >
            ↻ Bootstrap Live Study (SQLite)
          </button>
          <span className="h-8 w-8 rounded-full bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-xs font-semibold text-indigo-200">
            DR
          </span>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        <aside className="w-60 shrink-0 border-r border-slate-800 bg-[#091122] p-3 hidden md:flex flex-col justify-between">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = activeNav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveNav(item.key)}
                  className={`w-full text-left rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-indigo-600/25 text-indigo-200 border border-indigo-500/40"
                      : "text-slate-300 hover:bg-slate-800/70"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="rounded-lg border border-slate-800 bg-[#0d172c] p-3 text-xs text-slate-400">
            <p className="text-slate-200 font-medium">{statusNotice}</p>
            <button
              type="button"
              onClick={() => setSignedIn(false)}
              className="mt-2 text-indigo-400 hover:underline"
            >
              Sign out
            </button>
          </div>
        </aside>

        <main className="flex-1 p-5 overflow-y-auto space-y-5">
          <div className="flex md:hidden gap-1.5 overflow-x-auto pb-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveNav(item.key)}
                className={`shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  activeNav === item.key
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-900 text-slate-300 border border-slate-800"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {activeNav === "dashboard" ? (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-2xl font-bold text-white">Command Centre</h1>
                  <p className="text-sm text-slate-400">Research overview and system status</p>
                </div>
                <span className="rounded-lg border border-slate-800 bg-[#0d172c] px-3 py-1.5 text-xs text-slate-300">
                  10 Dec 2026
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-xl border border-slate-800 bg-[#0d172c] p-4">
                  <p className="text-xs text-slate-400">Study Progress</p>
                  <p className="mt-2 text-3xl font-bold text-white">68%</p>
                  <p className="mt-1 text-xs text-emerald-400">On track</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0d172c] p-4">
                  <p className="text-xs text-slate-400">Participants</p>
                  <p className="mt-2 text-3xl font-bold text-white">248</p>
                  <p className="mt-1 text-xs text-slate-400">(enrolled)</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0d172c] p-4">
                  <p className="text-xs text-slate-400">System Health</p>
                  <p className="mt-2 text-3xl font-bold text-white">98.7%</p>
                  <p className="mt-1 text-xs text-emerald-400">Healthy</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0d172c] p-4">
                  <p className="text-xs text-slate-400">Next Milestone</p>
                  <p className="mt-2 text-2xl font-bold text-white">14 Dec 2026</p>
                  <p className="mt-1 text-xs text-slate-400">Task Review</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-800 bg-[#0d172c] p-5 space-y-3">
                  <h2 className="font-semibold text-white">Research Timeline</h2>
                  <ul className="space-y-2.5 text-sm text-slate-300">
                    <li className="flex justify-between">
                      <span>Prototype Complete</span>
                      <span className="text-emerald-400">30 Nov</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Pilot Study</span>
                      <span className="text-slate-400">14 Dec</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Analysis</span>
                      <span className="text-slate-400">28 Dec</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Report Draft</span>
                      <span className="text-slate-400">15 Jan</span>
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0d172c] p-5 space-y-3">
                  <h2 className="font-semibold text-white">Recent Activity</h2>
                  <ul className="space-y-2.5 text-sm text-slate-300">
                    <li className="flex justify-between">
                      <span>New study completed - 92% task success</span>
                      <span className="text-xs text-slate-400">2h ago</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Co-design feedback received</span>
                      <span className="text-xs text-slate-400">5h ago</span>
                    </li>
                    <li className="flex justify-between">
                      <span>Memory correction applied</span>
                      <span className="text-xs text-slate-400">8h ago</span>
                    </li>
                    <li className="flex justify-between">
                      <span>System health check passed</span>
                      <span className="text-xs text-slate-400">12h ago</span>
                    </li>
                  </ul>
                </div>
              </div>
            </section>
          ) : null}

          {activeNav === "companion" ? (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#0d172c] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-xl font-bold text-white">AI Companion Laboratory</h1>
                    <p className="text-xs text-slate-400">
                      Run scripted conversations and evaluate user responses
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleControlAction("Scripted Simulation")}
                    className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    ▶ Scripted Simulation
                  </button>
                </div>

                <div className="space-y-2.5 rounded-lg border border-slate-800 bg-[#081020] p-4 max-h-80 overflow-y-auto">
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`rounded-lg px-3.5 py-2.5 text-sm max-w-xl ${
                        m.sender === "user"
                          ? "ml-auto bg-indigo-600 text-white"
                          : "bg-slate-800/90 text-slate-100"
                      }`}
                    >
                      {m.text}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  {["Challenge", "Correct", "Redirect", "Pause", "End"].map((ctrl) => (
                    <button
                      key={ctrl}
                      type="button"
                      onClick={() => handleControlAction(ctrl)}
                      className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200"
                    >
                      {ctrl}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Type a message or test prompt..."
                    className="flex-1 rounded-lg border border-slate-700 bg-[#070f20] px-3 py-2 text-sm text-white outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-medium text-white"
                  >
                    Send
                  </button>
                </form>
              </div>

              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-xl border border-slate-800 bg-[#0d172c] p-4 space-y-2">
                  <h2 className="font-semibold text-white">Scenario Context</h2>
                  <p className="text-xs text-slate-300">Scenario: Emotional Support</p>
                  <p className="text-xs text-slate-300">Difficulty: Medium</p>
                  <p className="text-xs text-slate-400">
                    Task: Manage the AI response appropriately.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0d172c] p-4 space-y-2">
                  <h2 className="font-semibold text-white">Session Progress</h2>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full w-1/4 bg-indigo-500" />
                  </div>
                  <p className="text-xs text-slate-400">1 / 4 steps completed</p>
                </div>
              </div>
            </section>
          ) : null}

          {activeNav === "memory" ? (
            <section className="rounded-xl border border-slate-800 bg-[#0d172c] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-xl font-bold text-white">Memory &amp; Control Lab</h1>
                  <p className="text-xs text-slate-400">
                    Inspect, correct and manage AI memory
                  </p>
                </div>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs text-emerald-300">
                  Simulation Mode
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-800 bg-[#081020] p-4 space-y-2">
                  <h2 className="text-sm font-semibold text-white">Current Memory (View Only)</h2>
                  <p className="text-sm text-slate-300">{memoryText}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#081020] p-4 space-y-3">
                  <h2 className="text-sm font-semibold text-white">Correction Workflow</h2>
                  <textarea
                    rows={3}
                    value={correctionInput}
                    onChange={(e) => setCorrectionInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-[#070f20] p-2.5 text-sm text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCorrection}
                    className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Apply Correction
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#081020] p-4 space-y-2">
                <h2 className="text-sm font-semibold text-white">Memory Timeline</h2>
                {memoryLog.map((entry, i) => (
                  <p key={i} className="text-xs text-slate-300">
                    {entry}
                  </p>
                ))}
              </div>
            </section>
          ) : null}

          {activeNav === "experiments" ? (
            <section className="rounded-xl border border-slate-800 bg-[#0d172c] p-5 space-y-4">
              <h1 className="text-xl font-bold text-white">Experiment Studio</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3 rounded-lg border border-slate-800 bg-[#081020] p-4">
                  <label className="block text-xs text-slate-400">Protocol Version</label>
                  <input
                    type="text"
                    value={protocolVersion}
                    onChange={(e) => setProtocolVersion(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-[#070f20] px-3 py-2 text-sm text-white"
                  />
                  <label className="block text-xs text-slate-400">Task Set</label>
                  <input
                    type="text"
                    value={taskSet}
                    onChange={(e) => setTaskSet(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-[#070f20] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="space-y-2 rounded-lg border border-slate-800 bg-[#081020] p-4 text-sm text-slate-300">
                  <h2 className="font-semibold text-white">Study Lifecycle</h2>
                  <p>Design Complete ✓</p>
                  <p>Review Approved ✓</p>
                  <p>Running... 72%</p>
                  <p className="text-slate-400">Analysis Pending</p>
                </div>
              </div>
            </section>
          ) : null}

          {activeNav === "analytics" ? (
            <section className="rounded-xl border border-slate-800 bg-[#0d172c] p-5 space-y-4">
              <h1 className="text-xl font-bold text-white">Research Analytics</h1>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-lg border border-slate-800 bg-[#081020] p-4">
                  <p className="text-xs text-slate-400">Comprehension</p>
                  <p className="mt-1 text-2xl font-bold text-white">92%</p>
                  <p className="text-xs text-emerald-400">↑ +6%</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#081020] p-4">
                  <p className="text-xs text-slate-400">Task Success</p>
                  <p className="mt-1 text-2xl font-bold text-white">87%</p>
                  <p className="text-xs text-emerald-400">↑ +5%</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#081020] p-4">
                  <p className="text-xs text-slate-400">Control Use</p>
                  <p className="mt-1 text-2xl font-bold text-white">76%</p>
                  <p className="text-xs text-indigo-300">↑ +4%</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#081020] p-4">
                  <p className="text-xs text-slate-400">Usability</p>
                  <p className="mt-1 text-2xl font-bold text-white">90%</p>
                  <p className="text-xs text-emerald-400">↑ +3%</p>
                </div>
              </div>
            </section>
          ) : null}

          {activeNav === "codesign" ? (
            <section className="rounded-xl border border-slate-800 bg-[#0d172c] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-xl font-bold text-white">Citizen Co-Design Studio</h1>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newProposalTitle}
                    onChange={(e) => setNewProposalTitle(e.target.value)}
                    placeholder="New proposal title..."
                    className="rounded-lg border border-slate-700 bg-[#070f20] px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddProposal}
                    className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    + New Proposal
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  {proposals.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProposalId(p.id)}
                      className={`w-full text-left rounded-lg border p-3.5 ${
                        selectedProposal.id === p.id
                          ? "border-indigo-500 bg-[#0d1f3c]"
                          : "border-slate-800 bg-[#081020]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm text-white">{p.title}</span>
                        <span className="text-xs text-indigo-300">{p.status}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">Submitted by: {p.submittedBy}</p>
                    </button>
                  ))}
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#081020] p-4 space-y-2">
                  <h2 className="font-semibold text-white">{selectedProposal.title}</h2>
                  <p className="text-sm text-slate-300">{selectedProposal.rationale}</p>
                  <p className="text-xs text-slate-400">Status: {selectedProposal.status}</p>
                </div>
              </div>
            </section>
          ) : null}

          {activeNav === "literature" || activeNav === "docs" ? (
            <section className="rounded-xl border border-slate-800 bg-[#0d172c] p-5 space-y-4">
              <h1 className="text-xl font-bold text-white">
                {activeNav === "literature"
                  ? "Literature & Evidence Hub"
                  : "AEGIS Research Documentation"}
              </h1>
              <input
                type="text"
                value={litQuery}
                onChange={(e) => setLitQuery(e.target.value)}
                placeholder="Search by keyword, author or topic..."
                className="w-full rounded-lg border border-slate-700 bg-[#070f20] px-3.5 py-2 text-sm text-white outline-none"
              />
              <div className="rounded-lg border border-slate-800 bg-[#081020] p-4 space-y-1.5">
                <h2 className="font-semibold text-white">
                  AI Companion Safety: A Review of Current Approaches
                </h2>
                <p className="text-xs text-slate-400">
                  Evaluates user agency, memory correction workflows, and transparent audit trails
                  across conversational AI systems.
                </p>
              </div>
            </section>
          ) : null}

          {activeNav === "governance" ? (
            <section className="rounded-xl border border-slate-800 bg-[#0d172c] p-5 space-y-4">
              <h1 className="text-xl font-bold text-white">Security &amp; Governance Centre</h1>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["permissions", "Access & Permissions"],
                    ["consent", "Consent"],
                    ["audit", "Audit Trail"],
                    ["repro", "Reproducibility"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setGovTab(key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                      govTab === key
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-900 text-slate-300 border border-slate-800"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#081020] p-4 text-sm text-slate-300 space-y-1">
                <p>Active Tab: {govTab}</p>
                <p>Protocol Version: v1.0</p>
                <p>Data Retention: 5 years</p>
              </div>
            </section>
          ) : null}
        </main>
      </div>
    </div>
  );
}