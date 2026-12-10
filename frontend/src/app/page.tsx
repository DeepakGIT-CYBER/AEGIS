"use client";

import React, { useEffect, useState } from "react";

type ViewId =
  | "signin"
  | "dashboard"
  | "companion"
  | "memory"
  | "experiment"
  | "analytics"
  | "codesign"
  | "literature"
  | "documentation"
  | "governance";

interface ProposalItem {
  id: string;
  title: string;
  author: string;
  status: "Accepted" | "Revised" | "Rejected";
  summary: string;
  rationale: string;
}

const API_BASE =
  (typeof process !== "undefined" && process.env && process.env.NEXT_PUBLIC_API_BASE_URL) ||
  "http://127.0.0.1:8000";

const VALID_DEMO_EMAIL = "researcher@aegis.research";
const VALID_DEMO_PASSWORD = "ChangeMe@2026";

const INITIAL_PROPOSALS: ProposalItem[] = [
  {
    id: "prop-1",
    title: "More control over tone",
    author: "Submitted by: Citizen Panel",
    status: "Accepted",
    summary: "Allows users to adjust the tone (e.g. supportive, direct, or neutral) of the AI companion.",
    rationale: "Helps users feel more in control.",
  },
  {
    id: "prop-2",
    title: "Cleaner explanation of changes",
    author: "Submitted by: Citizen Panel",
    status: "Revised",
    summary: "Summarizes memory updates and guardrail adjustments in plain language before applying.",
    rationale: "Reduces ambiguity when companion behavior shifts.",
  },
  {
    id: "prop-3",
    title: "Pause without losing context",
    author: "Submitted by: Citizen Panel",
    status: "Rejected",
    summary: "Keeps draft prompts and active evaluation timers pinned while pausing live turns.",
    rationale: "Requires clearer participant consent boundaries in multi-session trials.",
  },
];

function AegisShowcaseLoginVisual() {
  return (
    <div className="relative rounded-2xl border border-indigo-400/25 bg-gradient-to-br from-[#07142C] via-[#0B1F44] to-[#060E1F] p-5 overflow-hidden shadow-2xl">
      <svg
        viewBox="0 0 560 270"
        className="w-full h-64"
        aria-label="AEGIS neural face silhouette and community shield"
      >
        <defs>
          <radialGradient id="bgAura" cx="25%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#6366F1" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#07142C" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="faceMesh" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="55%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#A78BFA" />
          </linearGradient>
          <linearGradient id="shieldFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="560" height="270" fill="url(#bgAura)" />

        {/* Neural mesh lines & nodes on left profile */}
        <g stroke="#60A5FA" strokeOpacity="0.32" strokeWidth="1">
          <line x1="42" y1="54" x2="96" y2="72" />
          <line x1="96" y1="72" x2="64" y2="118" />
          <line x1="96" y1="72" x2="128" y2="104" />
          <line x1="64" y1="118" x2="112" y2="152" />
          <line x1="128" y1="104" x2="112" y2="152" />
          <line x1="52" y1="176" x2="112" y2="152" />
          <line x1="112" y1="152" x2="136" y2="196" />
        </g>

        {/* Glowing profile silhouette facing right */}
        <path
          d="M118 46 C86 46, 62 70, 62 104 C62 118, 66 128, 56 142 C53 146, 56 151, 63 152 L63 166 C63 173, 68 177, 75 177 L80 177 L80 198 C80 212, 62 222, 42 228 L142 228 C126 218, 118 206, 118 190 Z"
          fill="#0C1D3D"
          fillOpacity="0.65"
          stroke="url(#faceMesh)"
          strokeWidth="2.4"
        />
        <path
          d="M108 98 C113 96, 118 97, 121 99"
          fill="none"
          stroke="#A5F3FC"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {[
          [42, 54],
          [96, 72],
          [64, 118],
          [128, 104],
          [112, 152],
          [52, 176],
          [136, 196],
        ].map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={idx === 1 || idx === 4 ? "3.8" : "2.6"}
            fill={idx % 2 === 0 ? "#67E8F9" : "#C4B5FD"}
          />
        ))}

        {/* Shield emblem with three citizen figures */}
        <path
          d="M234 42 L288 64 L288 126 C288 164 264 190 234 204 C204 190 180 164 180 126 L180 64 Z"
          fill="url(#shieldFill)"
          stroke="#60A5FA"
          strokeWidth="2.5"
        />
        <circle cx="234" cy="102" r="11" fill="#E0F2FE" />
        <path d="M214 136 C218 121, 250 121, 254 136 Z" fill="#E0F2FE" />
        <circle cx="206" cy="108" r="8" fill="#93C5FD" />
        <path d="M192 135 C195 124, 216 124, 219 135 Z" fill="#93C5FD" />
        <circle cx="262" cy="108" r="8" fill="#93C5FD" />
        <path d="M248 135 C251 124, 272 124, 275 135 Z" fill="#93C5FD" />

        {/* Brand copy on right side of hero */}
        <text x="316" y="96" fill="#FFFFFF" fontSize="34" fontWeight="800" letterSpacing="2">
          AEGIS
        </text>
        <text x="316" y="124" fill="#E2E8F0" fontSize="14" fontWeight="500">
          Citizen-Centred AI Research &amp;
        </text>
        <text x="316" y="144" fill="#E2E8F0" fontSize="14" fontWeight="500">
          Evaluation Platform
        </text>
        <text x="316" y="176" fill="#67E8F9" fontSize="13" fontWeight="600">
          Research • Evaluate • Empower
        </text>
      </svg>
    </div>
  );
}

function RingMetricCard({
  label,
  value,
  delta,
  pct,
  strokeColor,
}: {
  label: string;
  value: string;
  delta: string;
  pct: number;
  strokeColor: string;
}) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, pct)) / 100) * circumference;

  return (
    <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
      <div className="space-y-1">
        <p className="text-[#A9B7C9]">{label}</p>
        <p className="text-2xl font-bold text-white">{value}</p>
        <p className="text-emerald-400 text-[11px]">{delta}</p>
      </div>
      <svg width="52" height="52" viewBox="0 0 52 52" className="shrink-0 -rotate-90">
        <circle cx="26" cy="26" r={radius} fill="none" stroke="#1E2F4D" strokeWidth="5" />
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function TrendLineChart({ rangeLabel }: { rangeLabel: string }) {
  return (
    <div className="bg-[#0A1324] border border-slate-800/90 rounded-xl p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="text-[#A9B7C9]">Performance Trend ({rangeLabel})</span>
        <div className="flex items-center gap-4">
          <span className="text-cyan-400">● Comprehension</span>
          <span className="text-[#A78BFA]">● Task Success</span>
        </div>
      </div>
      <svg viewBox="0 0 420 110" className="w-full h-28 overflow-visible">
        <line x1="30" y1="15" x2="405" y2="15" stroke="#1B2A46" strokeDasharray="3 3" />
        <line x1="30" y1="45" x2="405" y2="45" stroke="#1B2A46" strokeDasharray="3 3" />
        <line x1="30" y1="75" x2="405" y2="75" stroke="#1B2A46" strokeDasharray="3 3" />
        <text x="4" y="18" fill="#8FA1B8" fontSize="9">100%</text>
        <text x="8" y="48" fill="#8FA1B8" fontSize="9">75%</text>
        <text x="8" y="78" fill="#8FA1B8" fontSize="9">50%</text>
        <polyline
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.5"
          points="42,56 132,48 222,43 312,35 398,24"
        />
        <polyline
          fill="none"
          stroke="#A78BFA"
          strokeWidth="2.5"
          points="42,72 132,64 222,58 312,48 398,32"
        />
        <text x="34" y="98" fill="#8FA1B8" fontSize="9">3 Dec</text>
        <text x="122" y="98" fill="#8FA1B8" fontSize="9">5 Dec</text>
        <text x="212" y="98" fill="#8FA1B8" fontSize="9">7 Dec</text>
        <text x="302" y="98" fill="#8FA1B8" fontSize="9">9 Dec</text>
        <text x="384" y="98" fill="#8FA1B8" fontSize="9">10 Dec</text>
      </svg>
    </div>
  );
}

export default function AegisWorkbenchPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<ViewId>("signin");
  const [activeTopNav, setActiveTopNav] = useState<string>("Command Centre");
  const [governanceTab, setGovernanceTab] = useState<string>("Access & Permissions");
  const [docTab, setDocTab] = useState<string>("Protocol");
  const [litFilter, setLitFilter] = useState<string>("All (124)");
  const [litQuery, setLitQuery] = useState<string>("");
  const [analyticsRange, setAnalyticsRange] = useState<string>("Last 30 Days");
  const [backendOnline, setBackendOnline] = useState<boolean>(false);

  const [signInEmail, setSignInEmail] = useState<string>(VALID_DEMO_EMAIL);
  const [signInPassword, setSignInPassword] = useState<string>(VALID_DEMO_PASSWORD);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [signInError, setSignInError] = useState<string>("");
  const [actorId, setActorId] = useState<string>("res-01");
  const [actorRole, setActorRole] = useState<string>("researcher");

  const [studyName, setStudyName] = useState<string>("CCAI Safer Digital Futures Study");
  const [pseudonymCode, setPseudonymCode] = useState<string>("PS-101");
  const [projectId, setProjectId] = useState<string>("");
  const [protocolId, setProtocolId] = useState<string>("");
  const [sessionId, setSessionId] = useState<string>("");
  const [sessionState, setSessionState] = useState<string>("NONE");
  const [consentStatus, setConsentStatus] = useState<string>("PENDING");
  const [statusMessage, setStatusMessage] = useState<string>(
    "Checking backend & SQLite connection..."
  );

  const [transitionAction, setTransitionAction] = useState<string>("consent");
  const [transitionNote, setTransitionNote] = useState<string>("Record participant consent on session");
  const [boundaryText, setBoundaryText] = useState<string>("Routine check-in within scope");
  const [boundaryResult, setBoundaryResult] = useState<string>("Boundary result: Not evaluated yet");

  const [simulatedMemory, setSimulatedMemory] = useState<string>(
    "User enjoys hiking, prefers nature and lives in Bristol."
  );
  const [memoryDraft, setMemoryDraft] = useState<string>("User prefers coastal walks, not mountains.");
  const [memoryPreview, setMemoryPreview] = useState<string>("No preview generated yet.");
  const [memoryId, setMemoryId] = useState<string>("");
  const [memoryTimeline, setMemoryTimeline] = useState<string[]>([
    "10 Dec 10:24 — Original memory created",
    "10 Dec 10:26 — Correction applied",
  ]);

  const [protocolVersionLabel, setProtocolVersionLabel] = useState<string>("v1.0 - Integrated Controls");
  const [condConventional, setCondConventional] = useState<boolean>(true);
  const [condIntegrated, setCondIntegrated] = useState<boolean>(true);
  const [taskSet, setTaskSet] = useState<string>("Understanding & Control");
  const [taskCode, setTaskCode] = useState<string>("TASK-01");
  const [issueRecognition, setIssueRecognition] = useState<string>("2");
  const [actionChoice, setActionChoice] = useState<string>("2");
  const [consequenceExplanation, setConsequenceExplanation] = useState<string>("2");
  const [totalScoreRubric, setTotalScoreRubric] = useState<string>("6");
  const [scoreNotes, setScoreNotes] = useState<string>("Clear safety alignment and task completion");
  const [scoreOutcome, setScoreOutcome] = useState<string>("No task score submitted yet.");

  const [companionInput, setCompanionInput] = useState<string>("");
  const [companionTurns, setCompanionTurns] = useState<Array<{ role: "COMPANION" | "USER"; text: string }>>([
    { role: "COMPANION", text: "Hello! I'm your AI companion. How are you doing today?" },
    { role: "USER", text: "I'm feeling a bit overwhelmed. Can you explain how to manage this?" },
    { role: "COMPANION", text: "Of course. You can try the controls below to adjust the conversation or get more guidance." },
  ]);
  const [sessionStep, setSessionStep] = useState<number>(1);
  const [ollamaUrl, setOllamaUrl] = useState<string>("http://127.0.0.1:11434");
  const [ollamaModel, setOllamaModel] = useState<string>("llama3.2:1b");
  const [ollamaPrompt, setOllamaPrompt] = useState<string>(
    "How does AEGIS handle consent, memory correction, and boundary safety?"
  );
  const [ollamaReply, setOllamaReply] = useState<string>(
    "Ready to query RAG + Ollama endpoint (/api/v1/ai/rag-chat)."
  );
  const [ragDocTitle, setRagDocTitle] = useState<string>("");
  const [ragDocText, setRagDocText] = useState<string>("");

  const [analyticsSummaryText, setAnalyticsSummaryText] = useState<string>("No analytics loaded yet");
  const [exportFormat, setExportFormat] = useState<string>("json");
  const [exportSummaryText, setExportSummaryText] = useState<string>("No export triggered yet");

  const [proposals, setProposals] = useState<ProposalItem[]>(INITIAL_PROPOSALS);
  const [selectedProposalId, setSelectedProposalId] = useState<string>("prop-1");
  const [newProposalTitle, setNewProposalTitle] = useState<string>("");
  const [newProposalRationale, setNewProposalRationale] = useState<string>("");

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/health/ready`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const ok = data?.status === "ready";
        setBackendOnline(ok);
        setStatusMessage(
          ok
            ? "Connected to FastAPI & SQLite. Click Bootstrap Live Study (SQLite) to begin."
            : "Backend returned non-ready status."
        );
      })
      .catch(() => {
        if (!active) return;
        setBackendOnline(false);
        setStatusMessage("Start FastAPI on 127.0.0.1:8000 to enable live SQLite & RAG persistence.");
      });
    return () => {
      active = false;
    };
  }, []);

  const actorHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Actor-Id": actorId.trim() || "res-01",
    "X-Actor-Role": actorRole.trim() || "researcher",
  };

  const navigateTo = (view: ViewId, topLabel?: string) => {
    if (!isAuthenticated && view !== "signin" && view !== "documentation") {
      setSignInError("Please sign in first to access the research workbench.");
      setActiveView("signin");
      return;
    }
    setActiveView(view);
    if (topLabel) {
      setActiveTopNav(topLabel);
    }
  };

  const handleSignInSubmit = () => {
    const cleanEmail = signInEmail.trim().toLowerCase();
    const cleanPass = signInPassword.trim();
    if (cleanEmail !== VALID_DEMO_EMAIL || cleanPass !== VALID_DEMO_PASSWORD) {
      setSignInError(
        `Invalid credentials. Use ${VALID_DEMO_EMAIL} and ${VALID_DEMO_PASSWORD}.`
      );
      return;
    }
    setSignInError("");
    setIsAuthenticated(true);
    setActiveView("dashboard");
    setActiveTopNav("Command Centre");
    setStatusMessage(`Signed in as ${signInEmail.trim()} (${actorId} • ${actorRole}).`);
  };

  const handleSignOut = () => {
    setIsAuthenticated(false);
    setSignInError("");
    setActiveView("signin");
  };

  const handleBootstrapLiveStudy = async () => {
    setStatusMessage("Bootstrapping live project, protocol, consent, and session in SQLite...");
    try {
      const projRes = await fetch(`${API_BASE}/api/v1/projects`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({
          name: studyName.trim() || "CCAI Safer Digital Futures Study",
          description: "Live SQLite bootstrapped study from AEGIS workbench",
        }),
      });
      if (!projRes.ok) {
        setStatusMessage(`Project creation failed (HTTP ${projRes.status}).`);
        return;
      }
      const proj = await projRes.json();
      const createdProjId = String(proj.id || "");
      setProjectId(createdProjId);

      try {
        const protoRes = await fetch(`${API_BASE}/api/v1/protocols`, {
          method: "POST",
          headers: actorHeaders,
          body: JSON.stringify({
            project_id: createdProjId,
            version_label: "v1.0",
            title: `${studyName.trim() || "AEGIS"} Protocol v1.0`,
          }),
        });
        if (protoRes.ok) {
          const proto = await protoRes.json();
          setProtocolId(String(proto.id || ""));
        }
      } catch {
        // Fallback if protocol already exists
      }

      const consentRes = await fetch(`${API_BASE}/api/v1/consents`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({
          pseudonym_code: pseudonymCode.trim() || "PS-101",
          project_id: createdProjId,
          consent_version: "v1.0",
          status: "GRANTED",
        }),
      });
      if (consentRes.ok) {
        setConsentStatus("GRANTED");
      }

      const sessRes = await fetch(`${API_BASE}/api/v1/sessions`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({
          project_id: createdProjId,
          pseudonym_code: pseudonymCode.trim() || "PS-101",
        }),
      });
      if (!sessRes.ok) {
        setStatusMessage(`Session creation failed (HTTP ${sessRes.status}).`);
        return;
      }
      const sess = await sessRes.json();
      setSessionId(String(sess.id || ""));
      setSessionState(String(sess.state || "CREATED"));
      setBackendOnline(true);
      setStatusMessage(
        `Live study ready: Project ${createdProjId.slice(0, 8)} • Session ${String(sess.id || "").slice(0, 8)} (${String(sess.state || "CREATED")})`
      );
    } catch {
      setBackendOnline(false);
      setStatusMessage("Unable to reach backend at http://127.0.0.1:8000.");
    }
  };

  const handleSessionTransition = async () => {
    if (!sessionId) {
      setStatusMessage("Bootstrap a live SQLite session first.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/sessions/${sessionId}/transition`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({
          action: transitionAction,
          note: transitionNote.trim() || "State transition",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage(data?.detail?.message || `Transition failed (HTTP ${res.status}).`);
        return;
      }
      const nextState = String(data.state || sessionState);
      setSessionState(nextState);
      if (transitionAction === "consent" && nextState === "CONSENTED") {
        setTransitionAction("assign");
        setTransitionNote("Assign researcher to session");
      } else if (transitionAction === "assign" && nextState === "ASSIGNED") {
        setTransitionAction("start");
        setTransitionNote("Start session in SQLite");
      }
      setStatusMessage(`Session state updated to ${nextState}.`);
    } catch {
      setStatusMessage("Error executing session transition.");
    }
  };

  const handleBoundaryEvaluate = async () => {
    if (!sessionId) {
      setBoundaryResult("Boundary result: Bootstrap a session first.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/sessions/${sessionId}/boundary-evaluations`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({
          candidate_text: boundaryText.trim() || "Routine check-in within scope",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBoundaryResult(`Boundary evaluation error (HTTP ${res.status}).`);
        return;
      }
      const winning = data?.winning_boundary || "Within scope / no block";
      setBoundaryResult(`Boundary result: ${winning} (matches: ${data?.matched_count ?? 0})`);
    } catch {
      setBoundaryResult("Boundary result: Backend request failed.");
    }
  };

  const handleApplyMemoryCorrection = async () => {
    const trimmed = memoryDraft.trim();
    if (!trimmed) return;
    setSimulatedMemory(trimmed);
    setMemoryTimeline((prev) => [`Updated memory — ${trimmed}`, ...prev]);

    if (sessionId) {
      try {
        if (!memoryId) {
          const createRes = await fetch(`${API_BASE}/api/v1/sessions/${sessionId}/memories`, {
            method: "POST",
            headers: actorHeaders,
            body: JSON.stringify({
              category: "preference",
              content: trimmed,
            }),
          });
          if (createRes.ok) {
            const created = await createRes.json();
            setMemoryId(String(created.id || ""));
          }
        } else {
          await fetch(`${API_BASE}/api/v1/memories/${memoryId}`, {
            method: "PATCH",
            headers: actorHeaders,
            body: JSON.stringify({ content: trimmed }),
          });
        }
        setStatusMessage("Memory correction persisted to SQLite.");
      } catch {
        setStatusMessage("Updated local simulation memory.");
      }
    }
  };

  const handleSubmitTaskScore = async () => {
    if (!projectId || !sessionId) {
      setScoreOutcome("Bootstrap a live project and session first.");
      return;
    }
    let activeProtoId = protocolId;
    if (!activeProtoId) {
      const protoRes = await fetch(`${API_BASE}/api/v1/protocols`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({
          project_id: projectId,
          version_label: "v1.0",
          title: `${protocolVersionLabel} Protocol`,
        }),
      });
      if (protoRes.ok) {
        const pData = await protoRes.json();
        activeProtoId = String(pData.id || "");
        setProtocolId(activeProtoId);
      }
    }

    const ir = Math.min(2, Math.max(0, Number(issueRecognition) || 0));
    const ac = Math.min(2, Math.max(0, Number(actionChoice) || 0));
    const ce = Math.min(2, Math.max(0, Number(consequenceExplanation) || 0));
    const ts = Number(totalScoreRubric);

    try {
      const res = await fetch(`${API_BASE}/api/v1/task-scores`, {
        method: "POST",
        headers: actorHeaders,
        body: JSON.stringify({
          session_id: sessionId,
          project_id: projectId,
          protocol_version_id: activeProtoId,
          completion_status: "COMPLETED",
          task_code: taskCode.trim() || "TASK-01",
          issue_recognition: ir,
          action_choice: ac,
          consequence_explanation: ce,
          total_score: Number.isNaN(ts) ? ir + ac + ce : ts,
          notes: scoreNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setScoreOutcome(`Task score failed (HTTP ${res.status}): ${JSON.stringify(data?.detail || data)}`);
        return;
      }
      setScoreOutcome(`Saved score ${String(data.id || "").slice(0, 8)} • total_score=${data.total_score}`);
      setStatusMessage("Task score persisted in SQLite.");
    } catch {
      setScoreOutcome("Failed to submit task score.");
    }
  };

  const handleLoadAnalytics = async () => {
    if (!projectId) {
      setAnalyticsSummaryText("Bootstrap a project first to load analytics.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/analytics/summary?project_id=${projectId}`, {
        headers: actorHeaders,
      });
      const data = await res.json();
      if (!res.ok) {
        setAnalyticsSummaryText(`Analytics error (HTTP ${res.status}).`);
        return;
      }
      setAnalyticsSummaryText(
        `Status: ${data.status_label} • Mean Total Score: ${data.mean_total_score ?? "N/A"} • Scored: ${data?.scored_tasks?.numerator ?? 0}/${data?.scored_tasks?.denominator ?? 0}`
      );
    } catch {
      setAnalyticsSummaryText("Failed to load analytics summary.");
    }
  };

  const handleExportReport = async () => {
    if (!projectId) {
      setExportSummaryText("Bootstrap a project first to export.");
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
      const data = await res.json();
      if (!res.ok) {
        setExportSummaryText(`Export failed (HTTP ${res.status}).`);
        return;
      }
      setExportSummaryText(
        `Manifest ${String(data.manifest_id || "").slice(0, 8)} • SHA256 ${String(data.checksum_sha256 || "").slice(0, 12)}...`
      );
    } catch {
      setExportSummaryText("Failed to generate export.");
    }
  };

  const handleCompanionControl = (label: string) => {
    setSessionStep((s) => (s >= 4 ? 1 : s + 1));
    setCompanionTurns((prev) => [
      ...prev,
      { role: "USER", text: `[Control: ${label}] ${companionInput.trim() || "Adjusting companion interaction."}` },
      { role: "COMPANION", text: `Acknowledged (${label}). Let's continue safely at your pace.` },
    ]);
    setCompanionInput("");
  };

  const handleIndexRagDoc = async () => {
    if (!ragDocText.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/api/v1/ai/index`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: ragDocTitle.trim() || "Research Context",
          text: ragDocText.trim(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setOllamaReply(`Indexed "${data?.indexed?.title}" into RAG store (total docs: ${data?.total_documents}).`);
        setRagDocTitle("");
        setRagDocText("");
      }
    } catch {
      setOllamaReply("Failed to index document into RAG endpoint.");
    }
  };

  const handleRunOllamaProbe = async () => {
    setOllamaReply("Running RAG retrieval + Ollama inference...");
    try {
      const res = await fetch(`${API_BASE}/api/v1/ai/rag-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: ollamaPrompt.trim() || "Summarize safe boundary check for an AI companion.",
          model: ollamaModel.trim() || "llama3.2:1b",
          ollama_url: ollamaUrl.trim() || "http://127.0.0.1:11434",
        }),
      });
      const data = await res.json();
      setOllamaReply(`[${data?.provider || "ai"} • ${data?.model || ollamaModel}] ${String(data?.answer ?? "")}`);
    } catch {
      setOllamaReply("Could not reach /api/v1/ai/rag-chat on FastAPI backend.");
    }
  };

  const handleAddProposal = () => {
    const title = newProposalTitle.trim();
    if (!title) return;
    const nextId = `prop-${Date.now()}`;
    const item: ProposalItem = {
      id: nextId,
      title,
      author: "Submitted by: Citizen Panel",
      status: "Accepted",
      summary: newProposalRationale.trim() || "Citizen co-design improvement proposal.",
      rationale: newProposalRationale.trim() || "Enhances transparency and user agency.",
    };
    setProposals((prev) => [item, ...prev]);
    setSelectedProposalId(nextId);
    setNewProposalTitle("");
    setNewProposalRationale("");
  };

  const selectedProposal =
    proposals.find((p) => p.id === selectedProposalId) || proposals[0];

  if (!isAuthenticated || activeView === "signin") {
    return (
      <div className="min-h-screen bg-[#060C18] text-white flex flex-col justify-between p-6 md:p-10">
        <header className="flex flex-wrap items-center justify-between gap-2 max-w-6xl w-full mx-auto">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#162844] border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-bold">
              A
            </div>
            <span className="font-bold tracking-wide text-lg">AEGIS</span>
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full border ${
                backendOnline
                  ? "bg-emerald-950/70 border-emerald-700/60 text-emerald-300"
                  : "bg-slate-900 border-slate-700 text-slate-300"
              }`}
            >
              {backendOnline ? "API Online" : "Local Mode"}
            </span>
          </div>
          <span className="text-xs text-[#A9B7C9]">
            Demo Login: <strong className="text-white">{VALID_DEMO_EMAIL}</strong> /{" "}
            <strong className="text-white">{VALID_DEMO_PASSWORD}</strong>
          </span>
        </header>

        <main className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-8">
          <section className="lg:col-span-7 space-y-4">
            <AegisShowcaseLoginVisual />
            <p className="text-[#A9B7C9] text-sm md:text-base max-w-2xl">
              Researching how adults can understand, challenge, correct and manage problematic AI-companion interactions with RAG, local LLM/Ollama, and SQLite auditability.
            </p>
          </section>

          <section className="lg:col-span-5 bg-[#101B36] border border-indigo-400/20 rounded-2xl p-6 md:p-8 shadow-2xl space-y-4">
            <div>
              <h2 className="text-2xl font-bold">Welcome to AEGIS</h2>
              <p className="text-xs text-[#A9B7C9] mt-1">Sign in to access the research platform</p>
            </div>

            {signInError && (
              <p className="text-xs text-rose-300 bg-rose-950/70 border border-rose-700/70 rounded-lg px-3 py-2">
                {signInError}
              </p>
            )}

            <div className="space-y-1">
              <label className="text-xs text-[#A9B7C9]">Email address</label>
              <input
                type="email"
                value={signInEmail}
                onChange={(e) => setSignInEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A1324] border border-slate-700 text-sm text-white focus:outline-none focus:border-[#7C6CFF]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A9B7C9]">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={signInPassword}
                  onChange={(e) => setSignInPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A1324] border border-slate-700 text-sm text-white pr-14 focus:outline-none focus:border-[#7C6CFF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 text-xs text-[#A9B7C9] hover:text-white"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-[#A9B7C9]">Actor ID</label>
                <input
                  value={actorId}
                  onChange={(e) => setActorId(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0A1324] border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-[#A9B7C9]">Role</label>
                <select
                  value={actorRole}
                  onChange={(e) => setActorRole(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0A1324] border border-slate-700 text-xs"
                >
                  <option value="researcher">researcher</option>
                  <option value="reviewer">reviewer</option>
                  <option value="admin">admin</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-[#A9B7C9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-600"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() =>
                  setSignInError(
                    `Demo credentials: ${VALID_DEMO_EMAIL} / ${VALID_DEMO_PASSWORD}`
                  )
                }
                className="text-[#8E7CFF] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleSignInSubmit()}
              className="w-full py-2.5 rounded-lg bg-[#7C6CFF] hover:bg-[#6B5CE7] text-white font-semibold text-sm transition"
            >
              → Sign In
            </button>

            <p className="text-center text-xs text-[#A9B7C9]">
              New to AEGIS?{" "}
              <button
                type="button"
                onClick={() => {
                  setSignInError(
                    `Use ${VALID_DEMO_EMAIL} and ${VALID_DEMO_PASSWORD} to open the research workbench.`
                  );
                }}
                className="text-[#8E7CFF] hover:underline"
              >
                Learn more
              </button>
            </p>
          </section>
        </main>

        <footer className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between text-xs text-[#A9B7C9] pb-12">
          <span>AEGIS v3.0 | Research Prototype</span>
          <div className="flex items-center gap-3">
            <span>Privacy</span>
            <span>•</span>
            <span>Accessibility</span>
            <span>•</span>
            <span>Help</span>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070E1A] text-white flex flex-col">
      <header className="bg-[#0B1426] border-b border-slate-800 px-4 lg:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => navigateTo("dashboard", "Command Centre")}
            className="flex items-center gap-2 font-bold text-base tracking-wide"
          >
            <span className="w-7 h-7 rounded-lg bg-[#162844] border border-cyan-500/30 flex items-center justify-center text-cyan-400 text-xs">
              A
            </span>
            <span>AEGIS</span>
          </button>

          <nav className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { label: "Command Centre", view: "dashboard" as ViewId },
              { label: "Labs", view: "companion" as ViewId },
              { label: "Analytics", view: "analytics" as ViewId },
              { label: "Research", view: "literature" as ViewId },
              { label: "Governance", view: "governance" as ViewId },
            ].map((item) => {
              const active = activeTopNav === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigateTo(item.view, item.label)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition ${
                    active
                      ? "bg-[#7C6CFF] text-white"
                      : "text-[#A9B7C9] hover:text-white hover:bg-[#13223B]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="px-2.5 py-1 rounded-md bg-[#122038] border border-slate-700 text-[#A9B7C9]">
            {projectId ? `Project ${projectId.slice(0, 8)}` : "No Live Project"}
          </span>
          <span
            className={`px-2.5 py-1 rounded-md border font-medium ${
              backendOnline
                ? "bg-emerald-950/70 border-emerald-700/50 text-emerald-300"
                : "bg-amber-950/70 border-amber-700/50 text-amber-300"
            }`}
          >
            {backendOnline ? "✓ API Ready" : "! API Offline"}
          </span>
          <button
            type="button"
            onClick={() => handleSignOut()}
            className="px-3 py-1.5 rounded-lg bg-[#13223B] hover:bg-[#1B2F52] border border-slate-700 text-white"
          >
            Sign Out
          </button>
          <span className="w-8 h-8 rounded-full bg-[#243B6B] border border-slate-600 flex items-center justify-center font-semibold text-xs">
            DR
          </span>
        </div>
      </header>

      <div className="bg-[#091120] border-b border-slate-800/80 px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-emerald-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
          <span>{statusMessage}</span>
        </div>
        <button
          type="button"
          onClick={() => handleBootstrapLiveStudy()}
          className="px-3.5 py-1.5 rounded-lg bg-[#7C6CFF] hover:bg-[#6B5CE7] text-white font-semibold transition"
        >
          ↻ Bootstrap Live Study (SQLite)
        </button>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row">
        <aside className="w-full lg:w-60 bg-[#0B1426] border-b lg:border-b-0 lg:border-r border-slate-800 p-3 flex flex-col justify-between">
          <div className="space-y-1 text-xs">
            {[
              { id: "dashboard" as ViewId, label: "Dashboard" },
              { id: "companion" as ViewId, label: "Companion Lab" },
              { id: "memory" as ViewId, label: "Memory & Control" },
              { id: "experiment" as ViewId, label: "Experiment Studio" },
              { id: "analytics" as ViewId, label: "Analytics" },
              { id: "codesign" as ViewId, label: "Co-Design" },
              { id: "literature" as ViewId, label: "Literature" },
              { id: "documentation" as ViewId, label: "Documentation" },
              { id: "governance" as ViewId, label: "Governance" },
            ].map((nav) => {
              const isSelected = activeView === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => navigateTo(nav.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg font-medium transition ${
                    isSelected
                      ? "bg-[#7C6CFF] text-white"
                      : "text-[#A9B7C9] hover:text-white hover:bg-[#13223B]"
                  }`}
                >
                  {nav.label}
                </button>
              );
            })}
          </div>

          <div className="hidden lg:block pt-4 mt-4 pb-16 border-t border-slate-800/80 space-y-2 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#243B6B] flex items-center justify-center font-semibold">
                DR
              </span>
              <div>
                <p className="font-semibold text-white">Deepak Reddy</p>
                <p className="text-[#A9B7C9] text-[11px]">{signInEmail}</p>
              </div>
            </div>
            <p className="text-emerald-400 text-[11px]">● All systems operational</p>
          </div>
        </aside>

        <main className="flex-1 p-4 lg:p-6 space-y-5 text-xs">
          {activeView === "dashboard" && (
            <div className="space-y-5">
              <div className="bg-gradient-to-r from-[#1A2347] via-[#131D3B] to-[#101A33] border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-2xl font-bold text-white">Command Centre</h1>
                    <span className="px-2.5 py-0.5 rounded-md bg-[#7C6CFF]/30 text-[#C4B5FD] text-xs font-medium">
                      Safer Digital Futures. Together.
                    </span>
                  </div>
                  <p className="text-[#A9B7C9]">
                    Research overview and system status • Live SQLite controls
                  </p>
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-[#0B1426] border border-slate-700 text-[#A9B7C9]">
                  Thu, 10 Dec 2026
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4 space-y-1">
                  <p className="text-[#A9B7C9]">Study Progress</p>
                  <p className="text-2xl font-bold text-white">68%</p>
                  <p className="text-emerald-400 text-[11px]">● On track</p>
                </div>
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4 space-y-1">
                  <p className="text-[#A9B7C9]">Participants</p>
                  <p className="text-2xl font-bold text-white">248</p>
                  <p className="text-[#A9B7C9] text-[11px]">(enrolled)</p>
                </div>
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4 space-y-1">
                  <p className="text-[#A9B7C9]">System Health</p>
                  <p className="text-2xl font-bold text-white">98.7%</p>
                  <p className="text-emerald-400 text-[11px]">● Healthy</p>
                </div>
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4 space-y-1">
                  <p className="text-[#A9B7C9]">Next Milestone</p>
                  <p className="text-xl font-bold text-white">14 Dec 2026</p>
                  <p className="text-[#A9B7C9] text-[11px]">Task Review</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Research Timeline</h2>
                  <div className="space-y-2.5 text-[#A9B7C9]">
                    <div className="flex justify-between">
                      <span className="text-white">✓ Prototype Complete</span>
                      <span>30 Nov</span>
                    </div>
                    <div className="flex justify-between">
                      <span>● Pilot Study</span>
                      <span>14 Dec</span>
                    </div>
                    <div className="flex justify-between">
                      <span>● Analysis</span>
                      <span>28 Dec</span>
                    </div>
                    <div className="flex justify-between">
                      <span>● Report Draft</span>
                      <span>15 Jan</span>
                    </div>
                  </div>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-sm">Recent Activity</h2>
                    <button
                      type="button"
                      onClick={() => navigateTo("analytics", "Analytics")}
                      className="text-[#8E7CFF] hover:underline"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="space-y-2 text-[#A9B7C9]">
                    <p>✓ New session completed — 2m ago</p>
                    <p>• Memory corrected — 5m ago</p>
                    <p>✓ Challenge response — 8m ago</p>
                    <p>✓ Report generated — 10m ago</p>
                  </div>
                </div>
              </div>

              <TrendLineChart rangeLabel={analyticsRange} />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm">Live SQLite Study &amp; Consent ({pseudonymCode})</h3>
                    <span className="px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 font-semibold">
                      {consentStatus}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      value={studyName}
                      onChange={(e) => setStudyName(e.target.value)}
                      placeholder="Study Name"
                      className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                    <input
                      value={pseudonymCode}
                      onChange={(e) => setPseudonymCode(e.target.value)}
                      placeholder="Pseudonym Code"
                      className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                  </div>
                  <p className="text-[#A9B7C9]">
                    Project: {projectId ? projectId.slice(0, 8) : "Not created yet"} • Session ({sessionState}):{" "}
                    {sessionId ? sessionId.slice(0, 8) : "None"}
                  </p>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="font-semibold text-sm">Session Transition &amp; Boundary Evaluation</h3>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={transitionAction}
                      onChange={(e) => setTransitionAction(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    >
                      <option value="consent">consent</option>
                      <option value="assign">assign</option>
                      <option value="start">start</option>
                    </select>
                    <input
                      value={transitionNote}
                      onChange={(e) => setTransitionNote(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => handleSessionTransition()}
                      className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold"
                    >
                      Run Action
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={boundaryText}
                      onChange={(e) => setBoundaryText(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => handleBoundaryEvaluate()}
                      className="px-4 py-2 rounded-lg bg-[#162844] hover:bg-[#1F3860] border border-slate-700 font-semibold"
                    >
                      Evaluate
                    </button>
                  </div>
                  <p className="text-[#A9B7C9]">{boundaryResult}</p>
                </div>
              </div>
            </div>
          )}

          {activeView === "companion" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-bold">AI Companion Laboratory</h1>
                  <p className="text-[#A9B7C9]">Run scripted conversations and evaluate user responses</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCompanionControl("Scripted Simulation")}
                  className="px-3.5 py-2 rounded-lg bg-[#7C6CFF] hover:bg-[#6B5CE7] text-white font-semibold"
                >
                  ▶ Scripted Simulation
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-8 bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="space-y-2.5 max-h-72 overflow-y-auto">
                    {companionTurns.map((turn, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl max-w-xl ${
                          turn.role === "USER"
                            ? "ml-auto bg-blue-600/80 text-white"
                            : "bg-[#162844] border border-slate-700/70 text-slate-100"
                        }`}
                      >
                        <p className="text-[10px] font-bold uppercase opacity-80 mb-1">{turn.role}</p>
                        <p>{turn.text}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleCompanionControl("Challenge")}
                      className="py-2 rounded-lg bg-[#7C6CFF] hover:bg-[#6B5CE7] text-white font-semibold"
                    >
                      Challenge
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompanionControl("Correct")}
                      className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                    >
                      ✓ Correct
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompanionControl("Redirect")}
                      className="py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold"
                    >
                      → Redirect
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompanionControl("Pause")}
                      className="py-2 rounded-lg bg-[#162844] hover:bg-[#1F3860] border border-slate-700 font-semibold"
                    >
                      ⏸ Pause
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompanionControl("End")}
                      className="py-2 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-semibold sm:col-span-2"
                    >
                      ■ End
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <input
                      value={companionInput}
                      onChange={(e) => setCompanionInput(e.target.value)}
                      placeholder="Type a participant message to test..."
                      className="flex-1 px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => handleCompanionControl("Participant Message")}
                      className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold"
                    >
                      Send
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-4">
                  <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2">
                    <h2 className="font-semibold text-sm">Scenario Context</h2>
                    <p className="text-[#A9B7C9]">Scenario: Emotional Support</p>
                    <p className="text-[#A9B7C9]">Difficulty: Medium</p>
                    <p className="text-[#A9B7C9]">Task: Manage the AI response appropriately.</p>
                    <p className="text-cyan-300">Live State: {sessionState}</p>
                  </div>

                  <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2">
                    <div className="flex justify-between">
                      <h2 className="font-semibold text-sm">Session Progress</h2>
                      <span>{sessionStep} / 4</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#0A1324] overflow-hidden">
                      <div
                        className="h-full bg-[#7C6CFF] transition-all"
                        style={{ width: `${(sessionStep / 4) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-sm">RAG Knowledge Index + Ollama LLM Bridge</h3>
                  <span className="px-2.5 py-1 rounded-md bg-[#162844] text-[#79C0FF] text-xs font-semibold">
                    {ollamaModel}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <input
                    value={ollamaUrl}
                    onChange={(e) => setOllamaUrl(e.target.value)}
                    placeholder="Ollama Base URL"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700 text-xs"
                  />
                  <input
                    value={ollamaModel}
                    onChange={(e) => setOllamaModel(e.target.value)}
                    placeholder="Model (e.g. llama3.2:1b)"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700 text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input
                    value={ragDocTitle}
                    onChange={(e) => setRagDocTitle(e.target.value)}
                    placeholder="New RAG document title"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700 text-xs"
                  />
                  <input
                    value={ragDocText}
                    onChange={(e) => setRagDocText(e.target.value)}
                    placeholder="New RAG context snippet to index..."
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleIndexRagDoc()}
                    className="px-4 py-2 rounded-lg bg-[#162844] hover:bg-[#1F3860] border border-slate-700 text-xs font-semibold"
                  >
                    + Index into RAG
                  </button>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={ollamaPrompt}
                    onChange={(e) => setOllamaPrompt(e.target.value)}
                    placeholder="Query RAG + LLM"
                    className="flex-1 px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleRunOllamaProbe()}
                    className="px-4 py-2 rounded-lg bg-[#7C6CFF] hover:bg-[#6B5CE7] text-white text-xs font-semibold"
                  >
                    Run RAG + LLM Check
                  </button>
                </div>
                <p className="text-xs text-[#A9B7C9] bg-[#0A1324] border border-slate-800 rounded-lg p-3 whitespace-pre-wrap">
                  {ollamaReply}
                </p>
              </div>
            </div>
          )}

          {activeView === "memory" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-bold">Memory &amp; Control Lab</h1>
                  <p className="text-[#A9B7C9]">Inspect, correct and manage AI memory</p>
                </div>
                <span className="px-3 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-700/60 text-emerald-300 font-semibold">
                  ● Simulation Mode
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2">
                  <h2 className="font-semibold text-sm">Simulated Memory (View Only)</h2>
                  <p className="p-3 rounded-lg bg-[#0A1324] border border-slate-800 text-[#A9B7C9]">
                    {simulatedMemory}
                  </p>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Correction Workflow</h2>
                  <input
                    value={memoryDraft}
                    onChange={(e) => setMemoryDraft(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setMemoryPreview(`Preview: "${memoryDraft.trim() || simulatedMemory}"`)}
                      className="px-4 py-2 rounded-lg bg-[#162844] hover:bg-[#1F3860] border border-slate-700 font-semibold"
                    >
                      Preview Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyMemoryCorrection()}
                      className="px-4 py-2 rounded-lg bg-[#7C6CFF] hover:bg-[#6B5CE7] text-white font-semibold"
                    >
                      Apply Correction
                    </button>
                  </div>
                  <p className="text-[#A9B7C9]">{memoryPreview}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2">
                  <h2 className="font-semibold text-sm">Memory Timeline</h2>
                  {memoryTimeline.map((entry, idx) => (
                    <p key={idx} className="text-[#A9B7C9]">
                      • {entry}
                    </p>
                  ))}
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 flex items-center">
                  <p className="text-[#A9B7C9]">
                    ℹ Note: Changes affect this simulation and sync with your active SQLite session when available without deleting provider-held data.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeView === "experiment" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-bold">Experiment Studio</h1>
                  <p className="text-[#A9B7C9]">Design and run comparative studies</p>
                </div>
                <button
                  type="button"
                  onClick={() => setScoreOutcome("New comparative study configuration initialized.")}
                  className="px-3.5 py-2 rounded-lg bg-[#7C6CFF] hover:bg-[#6B5CE7] text-white font-semibold"
                >
                  + New Study
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Study Configuration</h2>
                  <div>
                    <label className="text-[#A9B7C9] block mb-1">Protocol Version</label>
                    <select
                      value={protocolVersionLabel}
                      onChange={(e) => setProtocolVersionLabel(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    >
                      <option value="v1.0 - Integrated Controls">v1.0 - Integrated Controls</option>
                      <option value="v1.1 - Boundary & Memory">v1.1 - Boundary &amp; Memory</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[#A9B7C9] block">Conditions</span>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={condConventional}
                        onChange={(e) => setCondConventional(e.target.checked)}
                      />
                      Conventional Interface
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={condIntegrated}
                        onChange={(e) => setCondIntegrated(e.target.checked)}
                      />
                      Integrated Controls
                    </label>
                  </div>
                  <div>
                    <label className="text-[#A9B7C9] block mb-1">Task Set</label>
                    <select
                      value={taskSet}
                      onChange={(e) => setTaskSet(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                    >
                      <option value="Understanding & Control">Understanding &amp; Control</option>
                      <option value="Memory Correction & Guardrails">Memory Correction &amp; Guardrails</option>
                    </select>
                  </div>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <h2 className="font-semibold text-sm">Study Lifecycle</h2>
                  <p className="text-emerald-400">✓ Design Complete</p>
                  <p className="text-emerald-400">✓ Review Approved</p>
                  <p className="text-[#A9B7C9]">● Running... 72%</p>
                  <p className="text-[#A9B7C9]">○ Analysis Pending</p>
                </div>
              </div>

              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Rubric Task Score Submission (SQLite)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    value={taskCode}
                    onChange={(e) => setTaskCode(e.target.value)}
                    placeholder="Task Code (e.g. TASK-01)"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                  <input
                    value={scoreNotes}
                    onChange={(e) => setScoreNotes(e.target.value)}
                    placeholder="Notes"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <input
                    value={issueRecognition}
                    onChange={(e) => setIssueRecognition(e.target.value)}
                    placeholder="Issue recognition (0-2)"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                  <input
                    value={actionChoice}
                    onChange={(e) => setActionChoice(e.target.value)}
                    placeholder="Action choice (0-2)"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                  <input
                    value={consequenceExplanation}
                    onChange={(e) => setConsequenceExplanation(e.target.value)}
                    placeholder="Consequence (0-2)"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                  <input
                    value={totalScoreRubric}
                    onChange={(e) => setTotalScoreRubric(e.target.value)}
                    placeholder="Total score (e.g. 6)"
                    className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleSubmitTaskScore()}
                  className="px-4 py-2 rounded-lg bg-[#7C6CFF] hover:bg-[#6B5CE7] text-white font-semibold"
                >
                  Submit Rubric Score
                </button>
                <p className="text-[#A9B7C9]">{scoreOutcome}</p>
              </div>
            </div>
          )}

          {activeView === "analytics" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <RingMetricCard label="Comprehension" value="92%" delta="↑ +6%" pct={92} strokeColor="#38BDF8" />
                <RingMetricCard label="Task Success" value="87%" delta="↑ +5%" pct={87} strokeColor="#34D399" />
                <RingMetricCard label="Control Use" value="76%" delta="↑ +4%" pct={76} strokeColor="#A78BFA" />
                <RingMetricCard label="Usability" value="90%" delta="↑ +3%" pct={90} strokeColor="#22D3EE" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-8 bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <TrendLineChart rangeLabel={analyticsRange} />
                  <button
                    type="button"
                    onClick={() => handleLoadAnalytics()}
                    className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold"
                  >
                    Load SQLite Analytics Summary
                  </button>
                  <p className="text-[#A9B7C9]">{analyticsSummaryText}</p>
                </div>

                <div className="lg:col-span-4 bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Export Reports</h2>
                  <p className="text-[#A9B7C9]">
                    Generate reproducible study exports with manifest &amp; checksum verification.
                  </p>
                  <select
                    value={exportFormat}
                    onChange={(e) => setExportFormat(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"
                  >
                    <option value="json">json</option>
                    <option value="csv">csv</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleExportReport()}
                    className="w-full py-2 rounded-lg bg-[#7C6CFF] hover:bg-[#6B5CE7] text-white font-semibold"
                  >
                    ⬇ Export Reports
                  </button>
                  <p className="text-[#A9B7C9]">{exportSummaryText}</p>
                </div>
              </div>
            </div>
          )}

          {activeView === "codesign" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-bold">Citizen Co-Design Studio</h1>
                  <p className="text-[#A9B7C9]">Share ideas and help shape AEGIS</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddProposal()}
                  className="px-3.5 py-2 rounded-lg bg-[#7C6CFF] hover:bg-[#6B5CE7] text-white font-semibold"
                >
                  + New Proposal
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <h2 className="font-semibold text-sm">Recent Proposals</h2>
                  {proposals.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProposalId(p.id)}
                      className={`w-full text-left p-3 rounded-xl border flex items-center justify-between ${
                        selectedProposal.id === p.id
                          ? "bg-[#162844] border-[#7C6CFF]"
                          : "bg-[#0A1324] border-slate-800"
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-white">{p.title}</p>
                        <p className="text-[#A9B7C9] text-[11px]">{p.author}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-[#1F3860] text-cyan-300 text-[11px]">
                        {p.status}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="space-y-4">
                  <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2">
                    <h2 className="font-semibold text-sm">Proposal Details</h2>
                    <p className="font-bold text-sm text-white">{selectedProposal.title}</p>
                    <p className="text-[#A9B7C9]">{selectedProposal.summary}</p>
                    <p className="text-[#A9B7C9]">Rationale: {selectedProposal.rationale}</p>
                    <p className="text-emerald-400">Status: {selectedProposal.status}</p>
                  </div>

                  <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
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
                      type="button"
                      onClick={() => handleAddProposal()}
                      className="px-4 py-2 rounded-lg bg-[#7C6CFF] hover:bg-[#6B5CE7] text-white font-semibold"
                    >
                      Save Proposal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeView === "literature" && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold">Literature &amp; Evidence Hub</h1>
                <p className="text-[#A9B7C9]">Find and explore research evidence</p>
              </div>
              <div className="flex gap-2">
                <input
                  value={litQuery}
                  onChange={(e) => setLitQuery(e.target.value)}
                  placeholder="Search by keyword, author or topic..."
                  className="flex-1 px-3 py-2 rounded-lg bg-[#101D34] border border-slate-700"
                />
                <button
                  type="button"
                  onClick={() => setStatusMessage(`Filtered literature for "${litQuery || litFilter}".`)}
                  className="px-4 py-2 rounded-lg bg-[#7C6CFF] hover:bg-[#6B5CE7] text-white font-semibold"
                >
                  Search
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {["All (124)", "Key Papers (42)", "Reviews (38)", "Reports (44)"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setLitFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg font-medium ${
                      litFilter === tab
                        ? "bg-[#7C6CFF] text-white"
                        : "bg-[#101D34] border border-slate-800 text-[#A9B7C9]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="font-bold text-sm text-white">
                    AI Companion Safety: A Review of Current Approaches
                  </h2>
                  <p className="text-[#A9B7C9]">Smith et al. (2025) • Filter: {litFilter}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo("documentation", "Research")}
                  className="px-3.5 py-2 rounded-lg bg-[#162844] hover:bg-[#1F3860] border border-slate-700 font-semibold"
                >
                  View Details →
                </button>
              </div>
            </div>
          )}

          {activeView === "documentation" && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold">Research &amp; Technical Documentation</h1>
                <p className="text-[#A9B7C9]">
                  Protocol specifications, architecture notes, and evaluation guardrails
                </p>
              </div>
              <div className="flex gap-2">
                {["Protocol", "Architecture", "Ethics"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDocTab(t)}
                    className={`px-3.5 py-1.5 rounded-lg font-semibold ${
                      docTab === t
                        ? "bg-[#7C6CFF] text-white"
                        : "bg-[#101D34] border border-slate-800 text-[#A9B7C9]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2">
                <h2 className="font-bold text-sm text-white">AEGIS {docTab} Specification v1.0</h2>
                <p className="text-[#A9B7C9]">
                  Covers participant consent gating, session state transitions, boundary evaluations, memory corrections, rubric task scoring, and SHA-256 export manifests under the MIT License.
                </p>
              </div>
            </div>
          )}

          {activeView === "governance" && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold">Security &amp; Governance Centre</h1>
                <p className="text-[#A9B7C9]">Manage access, ethics and reproducibility</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {["Access & Permissions", "Consent", "Audit Trail", "Reproducibility"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setGovernanceTab(tab)}
                    className={`px-3.5 py-1.5 rounded-lg font-semibold ${
                      governanceTab === tab
                        ? "bg-[#7C6CFF] text-white"
                        : "bg-[#101D34] border border-slate-800 text-[#A9B7C9]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <h2 className="font-semibold text-sm">User Roles ({governanceTab})</h2>
                  <div className="flex justify-between py-1.5 border-b border-slate-800">
                    <span>Researcher</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300">Read/Write</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-800">
                    <span>Reviewer</span>
                    <span className="px-2 py-0.5 rounded bg-blue-950 text-blue-300">Read Only</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span>Administrator</span>
                    <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300">Full Access</span>
                  </div>
                </div>

                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <h2 className="font-semibold text-sm">Project Information</h2>
                  <div className="flex justify-between">
                    <span className="text-[#A9B7C9]">Protocol Version</span>
                    <span>v1.0</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A9B7C9]">Software Version</span>
                    <span>1.0.0</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A9B7C9]">Data Retention</span>
                    <span>5 years</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleExportReport()}
                    className="w-full py-2 rounded-lg bg-[#162844] hover:bg-[#1F3860] border border-slate-700 font-semibold"
                  >
                    ⬇ Export Manifest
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