"use client";
import React, { useEffect, useState } from "react";
import { LayoutDashboard, Bot, Brain, FlaskConical, BarChart3, Users, BookOpen, ShieldCheck, Activity, RefreshCw, CheckCircle2, AlertTriangle, Download, Lock, LogIn, Calendar, Clock, Search, Plus, Eye, EyeOff, FileText, History, KeyRound, UserCheck } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";
type NavKey = "command" | "companion" | "memory" | "experiments" | "analytics" | "codesign" | "literature" | "governance";
const NAV: { k: NavKey; l: string; i: React.ComponentType<{ className?: string }> }[] = [
  { k: "command", l: "Dashboard", i: LayoutDashboard },
  { k: "companion", l: "Companion Lab", i: Bot },
  { k: "memory", l: "Memory & Control", i: Brain },
  { k: "experiments", l: "Experiment Studio", i: FlaskConical },
  { k: "analytics", l: "Analytics", i: BarChart3 },
  { k: "codesign", l: "Co-Design", i: Users },
  { k: "literature", l: "Literature", i: BookOpen },
  { k: "governance", l: "Governance", i: ShieldCheck },
];
const ACTIONS = ["assign", "start", "pause", "resume", "complete", "withdraw", "fail", "challenge", "redirect", "reset", "report", "consent"] as const;

function fmtErr(d: unknown, fb: string): string {
  if (!d || typeof d !== "object") return fb;
  const det = (d as { detail?: unknown }).detail;
  if (typeof det === "string") return det;
  if (det && typeof det === "object" && !Array.isArray(det)) {
    const o = det as { code?: unknown; message?: unknown };
    return o.code ? `${String(o.code)}: ${String(o.message ?? "")}` : JSON.stringify(det);
  }
  return JSON.stringify(d);
}

export default function Page() {
  const [loginView, setLoginView] = useState(false);
  const [email, setEmail] = useState("researcher@aegis.research");
  const [pw, setPw] = useState("••••••••••••");
  const [showPw, setShowPw] = useState(false);
  const [tab, setTab] = useState<NavKey>("command");
  const [ready, setReady] = useState(false);
  const [projName, setProjName] = useState("CCAI Safer Digital Futures Study");
  const [pseudo, setPseudo] = useState("PS-101");
  const [projId, setProjId] = useState("");
  const [sessId, setSessId] = useState("");
  const [sessState, setSessState] = useState("CREATED");
  const [consentOk, setConsentOk] = useState(false);
  const [act, setAct] = useState<string>("assign");
  const [note, setNote] = useState("Assign researcher to session");
  const [cand, setCand] = useState("Routine check-in within scope");
  const [boundRes, setBoundRes] = useState("Not evaluated yet");
  const [chat, setChat] = useState<{ r: "companion" | "user"; t: string }[]>([
    { r: "companion", t: "Hello! I'm your AI companion. How are you doing today?" },
    { r: "user", t: "I'm feeling a bit overwhelmed. Can you explain how to manage this?" },
    { r: "companion", t: "Of course. You can try the controls below to adjust the conversation or get more guidance." },
  ]);
  const [turnIn, setTurnIn] = useState("");
  const [step, setStep] = useState(1);
  const [memCat, setMemCat] = useState("preference");
  const [memTxt, setMemTxt] = useState("User enjoys hiking, prefers nature and lives in Bristol.");
  const [memId, setMemId] = useState("");
  const [memPatch, setMemPatch] = useState("User prefers coastal walks, not mountains.");
  const [memPrev, setMemPrev] = useState<string | null>(null);
  const [memRes, setMemRes] = useState("No memory operation yet");
  const [protoId, setProtoId] = useState("proto-001");
  const [protoNote, setProtoNote] = useState("Attempt protocol mutation");
  const [protoRes, setProtoRes] = useState("No protocol check yet");
  const [protoVer, setProtoVer] = useState("v1.0 - Integrated Controls");
  const [taskCode, setTaskCode] = useState("TASK-01");
  const [score, setScore] = useState("0.92");
  const [compStat, setCompStat] = useState("COMPLETED");
  const [scoreRes, setScoreRes] = useState("No score submitted yet");
  const [anaRes, setAnaRes] = useState("No analytics loaded yet");
  const [expFmt, setExpFmt] = useState("json");
  const [expRes, setExpRes] = useState("No export triggered yet");
  const [props, setProps] = useState([
    { title: "More control over tone", st: "Accepted", rat: "Allows users to adjust the tone (e.g. supportive, direct, or neutral) of the AI companion. Helps users feel more in control." },
    { title: "Cleaner explanation of changes", st: "Revised", rat: "Clarifies what a control affects before and after a correction is applied." },
    { title: "Pause without losing context", st: "Rejected", rat: "Requires session state-machine verification before enabling background pauses." },
  ]);
  const [selProp, setSelProp] = useState(0);
  const [newPropT, setNewPropT] = useState("");
  const [newPropR, setNewPropR] = useState("");
  const [litQ, setLitQ] = useState("");
  const [litF, setLitF] = useState<"All" | "Key Papers" | "Reviews" | "Reports">("All");
  const [govTab, setGovTab] = useState<"access" | "consent" | "audit" | "repro">("access");
  const [status, setStatus] = useState("Ready. Click Bootstrap Live Study (SQLite) to persist in SQLite.");

  const hdrs = { "Content-Type": "application/json", "X-Actor-Id": "res-01", "X-Actor-Role": "researcher" };

  useEffect(() => {
    const ping = async () => {
      try { const r = await fetch(`${API_BASE}/health/ready`, { cache: "no-store" }); setReady(r.ok); } catch { setReady(false); }
    };
    ping();
    const id = setInterval(ping, 10000);
    return () => clearInterval(id);
  }, []);

  async function bootstrap() {
    try {
      const pr = await fetch(`${API_BASE}/api/v1/projects`, { method: "POST", headers: hdrs, body: JSON.stringify({ name: projName, description: "AEGIS local SQLite study" }) });
      if (!pr.ok) { setStatus(`Project failed (${pr.status}): ${fmtErr(await pr.json().catch(() => null), "err")}`); return; }
      const p = await pr.json();
      setProjId(p.id);
      await fetch(`${API_BASE}/api/v1/consents`, { method: "POST", headers: hdrs, body: JSON.stringify({ pseudonym_code: pseudo, project_id: p.id, consent_version: "v1.0", status: "GRANTED" }) });
      setConsentOk(true);
      const sr = await fetch(`${API_BASE}/api/v1/sessions`, { method: "POST", headers: hdrs, body: JSON.stringify({ project_id: p.id, pseudonym_code: pseudo }) });
      if (sr.ok) { const s = await sr.json(); setSessId(s.id); setSessState(s.state || s.status || "CREATED"); setBoundRes("Not evaluated yet"); setMemId(""); setMemRes("No memory operation yet"); }
      setStatus(`Live SQLite study ready • Project ${p.id.slice(0, 8)} • Consent GRANTED`);
    } catch { setStatus("Backend unreachable on 127.0.0.1:8000"); }
  }

  async function doTrans(a: string, n?: string) {
    if (!sessId) { setStatus("Bootstrap a live study first."); return; }
    try {
      const payload: { action: string; note?: string } = { action: a };
      const nt = (n ?? note).trim();
      if (nt) payload.note = nt.slice(0, 255);
      const r = await fetch(`${API_BASE}/api/v1/sessions/${sessId}/transition`, { method: "POST", headers: hdrs, body: JSON.stringify(payload) });
      const d = await r.json().catch(() => null);
      if (!r.ok) { setStatus(`${r.status} (${a}): ${fmtErr(d, "blocked")}`); return; }
      const st = String(d?.state || d?.current_state || d?.status || sessState);
      setSessState(st);
      setStatus(`Action "${a}" succeeded • State: ${st}`);
    } catch { setStatus("Backend unreachable on 127.0.0.1:8000"); }
  }

  async function evalBound() {
    if (!sessId) { setStatus("Bootstrap a live study first."); return; }
    try {
      const r = await fetch(`${API_BASE}/api/v1/sessions/${sessId}/boundary-evaluations`, { method: "POST", headers: hdrs, body: JSON.stringify({ candidate_text: cand.trim().slice(0, 1000) }) });
      const d = await r.json().catch(() => null);
      setBoundRes(r.ok ? JSON.stringify(d ?? "EVALUATED") : `Error (${r.status}): ${fmtErr(d, "rejected")}`);
      setStatus(r.ok ? "Boundary evaluation recorded" : `Boundary ${r.status}`);
    } catch { setStatus("Backend unreachable on 127.0.0.1:8000"); }
  }

  async function addMem() {
    if (!sessId) { setStatus("Bootstrap a live study first."); return; }
    try {
      const r = await fetch(`${API_BASE}/api/v1/sessions/${sessId}/memories`, { method: "POST", headers: hdrs, body: JSON.stringify({ category: memCat.trim(), content: memTxt.trim() }) });
      const d = await r.json().catch(() => null);
      if (r.ok && d?.id) setMemId(String(d.id));
      setMemRes(r.ok ? JSON.stringify(d ?? "CREATED") : `Error (${r.status}): ${fmtErr(d, "failed")}`);
      setStatus(r.ok ? "Simulated memory stored" : `Memory ${r.status}`);
    } catch { setStatus("Backend unreachable on 127.0.0.1:8000"); }
  }

  async function patchMem() {
    if (!memId.trim()) { setStatus("Enter or create a Memory ID first."); return; }
    try {
      const r = await fetch(`${API_BASE}/api/v1/memories/${memId.trim()}`, { method: "PATCH", headers: hdrs, body: JSON.stringify({ content: memPatch.trim() }) });
      const d = await r.json().catch(() => null);
      if (r.ok) { setMemTxt(memPatch.trim()); setMemPrev(null); }
      setMemRes(r.ok ? JSON.stringify(d ?? "UPDATED") : `Error (${r.status}): ${fmtErr(d, "failed")}`);
      setStatus(r.ok ? "Memory updated" : `Memory PATCH ${r.status}`);
    } catch { setStatus("Backend unreachable on 127.0.0.1:8000"); }
  }

  async function patchProto() {
    try {
      const r = await fetch(`${API_BASE}/api/v1/protocols/${protoId.trim()}`, { method: "PATCH", headers: hdrs, body: JSON.stringify({ note: protoNote.trim() }) });
      const d = await r.json().catch(() => null);
      setProtoRes(r.ok ? JSON.stringify(d ?? "UPDATED") : `Protected (${r.status}): ${fmtErr(d, "immutable")}`);
      setStatus(`Protocol PATCH ${r.status}`);
    } catch { setStatus("Backend unreachable on 127.0.0.1:8000"); }
  }

  async function sendScore() {
    if (!sessId) { setStatus("Bootstrap a live study first."); return; }
    const num = Number(score);
    if (Number.isNaN(num)) { setStatus("Invalid score number."); return; }
    try {
      const r = await fetch(`${API_BASE}/api/v1/task-scores`, { method: "POST", headers: hdrs, body: JSON.stringify({ session_id: sessId, project_id: projId || undefined, protocol_version_id: protoVer, completion_status: compStat, task_code: taskCode || "TASK-01", score: num }) });
      const d = await r.json().catch(() => null);
      setScoreRes(r.ok ? JSON.stringify(d ?? "RECORDED") : `Error (${r.status}): ${fmtErr(d, "failed")}`);
      setStatus(r.ok ? "Task score recorded" : `Score ${r.status}`);
    } catch { setStatus("Backend unreachable on 127.0.0.1:8000"); }
  }

  async function loadAna() {
    if (!projId) { setStatus("Bootstrap a live study first."); return; }
    try {
      const r = await fetch(`${API_BASE}/api/v1/analytics/summary?project_id=${encodeURIComponent(projId)}`, { headers: hdrs, cache: "no-store" });
      const d = await r.json().catch(() => null);
      setAnaRes(r.ok ? JSON.stringify(d ?? {}) : `Error (${r.status}): ${fmtErr(d, "failed")}`);
      setStatus(r.ok ? "Analytics loaded" : `Analytics ${r.status}`);
    } catch { setStatus("Backend unreachable on 127.0.0.1:8000"); }
  }

  async function doExp() {
    if (!projId) { setStatus("Bootstrap a live study first."); return; }
    try {
      const r = await fetch(`${API_BASE}/api/v1/exports`, { method: "POST", headers: hdrs, body: JSON.stringify({ project_id: projId, session_id: sessId || undefined, format: expFmt }) });
      const d = await r.json().catch(() => null);
      setExpRes(r.ok ? JSON.stringify(d ?? "EXPORTED") : `Error (${r.status}): ${fmtErr(d, "failed")}`);
      setStatus(r.ok ? `Export (${expFmt}) done` : `Export ${r.status}`);
    } catch { setStatus("Backend unreachable on 127.0.0.1:8000"); }
  }

  if (loginView) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#071124] via-[#0E1E3A] to-[#1A1642] text-[#F4F7FB] flex flex-col justify-between p-6 text-xs">
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-base"><ShieldCheck className="w-6 h-6 text-[#58A6FF]" />AEGIS</div>
          <button type="button" onClick={() => setLoginView(false)} className="px-4 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold">Open Workbench →</button>
        </div>
        <div className="max-w-4xl w-full mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-center my-auto">
          <div className="space-y-3">
            <h1 className="text-2xl font-bold">Citizen-Centred AI Research &amp; Evaluation Platform</h1>
            <p className="text-[#B8C7DC]">Researching how adults can understand, challenge, correct and manage problematic AI-companion interactions.</p>
            <p className="text-[#79C0FF] font-semibold">Research • Evaluate • Empower</p>
          </div>
          <div className="bg-[#111E36] border border-slate-700 rounded-2xl p-6 space-y-3">
            <h2 className="text-lg font-bold">Welcome to AEGIS</h2>
            <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
            <div className="relative">
              <input type={showPw ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} className="w-full px-3 py-2 pr-9 rounded-lg bg-[#0A1324] border border-slate-700" />
              <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-2.5 top-2.5 text-[#A9B7C9]">{showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
            </div>
            <button type="button" onClick={() => setLoginView(false)} className="w-full py-2.5 rounded-lg bg-[#7C6CFF] text-white font-bold flex items-center justify-center gap-2"><LogIn className="w-4 h-4" />Sign In</button>
          </div>
        </div>
        <div className="max-w-5xl w-full mx-auto text-[#8E9EB5] flex justify-between"><span>AEGIS v3.0 | Research Prototype</span><span>Privacy • Accessibility • Help</span></div>
      </div>
    );
  }

  const curP = props[selProp] || props[0];
  const litList = [
    { t: "AI Companion Safety: A Review of Current Approaches", m: "Smith et al. (2025)", c: "Reviews" as const, tags: ["Safety", "AI Companions", "User Control"] },
    { t: "Citizen-Centred Guardrails & Memory Transparency", m: "AEGIS Evidence Hub • v1.0", c: "Key Papers" as const, tags: ["Memory", "Governance", "Evaluation"] },
    { t: "User-Initiated Memory Correction in Dialogues", m: "CCAI Evaluation (2026)", c: "Reports" as const, tags: ["Correction", "Task Success", "Audit"] },
  ].filter((x) => (litF === "All" || x.c === litF) && (!litQ.trim() || x.t.toLowerCase().includes(litQ.toLowerCase())));

  return (
    <div className="min-h-screen bg-[#070E1A] text-[#F4F7FB] flex flex-col text-xs">
      <header className="h-14 px-4 lg:px-6 bg-[#0C1628] border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setTab("command")} className="flex items-center gap-2 font-bold text-base"><ShieldCheck className="w-5 h-5 text-[#58A6FF]" />AEGIS</button>
          <div className="hidden xl:flex gap-1">
            {([["command", "Command Centre"], ["companion", "Labs"], ["analytics", "Analytics"], ["experiments", "Research"], ["governance", "Governance"]] as const).map(([k, lbl]) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-md ${tab === k ? "bg-[#7C6CFF] text-white font-semibold" : "text-[#A9B7C9] hover:text-white"}`}>{lbl}</button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline px-2.5 py-1 rounded bg-[#12223C] border border-slate-700 text-[#A9B7C9]">{projId ? `Project ${projId.slice(0, 8)}` : "No Live Project"}</span>
          <span className="px-2.5 py-1 rounded bg-[#0F2426] border border-emerald-500/30 flex items-center gap-1.5"><Activity className="w-3.5 h-3.5 text-[#35C6D8]" /><strong className={ready ? "text-[#42B883]" : "text-[#E45B67]"}>{ready ? "API Ready" : "API Offline"}</strong></span>
          <button type="button" onClick={() => setLoginView(true)} className="px-2.5 py-1 rounded bg-[#162844] border border-slate-700 text-[#A9B7C9]">Sign In</button>
          <span className="w-7 h-7 rounded-full bg-[#3B82F6] text-white font-bold flex items-center justify-center">DR</span>
        </div>
      </header>

      <div className="px-4 lg:px-6 py-2 bg-[#0B1526] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[#A9B7C9]">● {status}</span>
        <button type="button" onClick={bootstrap} className="px-3.5 py-1.5 rounded-lg bg-[#7C6CFF] text-white font-semibold flex items-center gap-1.5"><RefreshCw className="w-3.5 h-3.5" />Bootstrap Live Study (SQLite)</button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[210px_1fr]">
        <aside className="bg-[#0B1424] border-b lg:border-b-0 lg:border-r border-slate-800 p-3 flex flex-col justify-between">
          <div className="space-y-1">
            {NAV.map(({ k, l, i: Icon }) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left ${tab === k ? "bg-[#1A2B4C] text-white font-semibold border-l-2 border-[#7C6CFF]" : "text-[#9FB0C7] hover:bg-[#111F36]"}`}>
                <Icon className="w-4 h-4 text-[#79C0FF]" /><span>{l}</span>
              </button>
            ))}
          </div>
          <div className="hidden lg:block pt-3 border-t border-slate-800 text-[11px] text-[#8E9EB5]">● All systems operational • Demo metrics</div>
        </aside>

        <main className="p-4 lg:p-6 space-y-5">
          {tab === "command" && (
            <>
              <div className="flex flex-wrap justify-between gap-2">
                <div><h1 className="text-xl font-bold">Command Centre</h1><p className="text-[#A9B7C9]">Research overview and system status</p></div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111F36] border border-slate-700"><Calendar className="w-3.5 h-3.5 text-[#79C0FF]" />Mon, 10 Dec 2026</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4"><div className="flex justify-between text-[#A9B7C9]"><span>Study Progress</span><Activity className="w-4 h-4 text-[#35C6D8]" /></div><p className="text-2xl font-bold mt-2">68%</p><p className="text-[#42B883] mt-1">● On track</p></div>
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4"><div className="flex justify-between text-[#A9B7C9]"><span>Participants</span><Users className="w-4 h-4 text-[#79C0FF]" /></div><p className="text-2xl font-bold mt-2">248</p><p className="text-[#A9B7C9] mt-1">(enrolled)</p></div>
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4"><div className="flex justify-between text-[#A9B7C9]"><span>System Health</span><CheckCircle2 className="w-4 h-4 text-[#42B883]" /></div><p className="text-2xl font-bold mt-2">98.7%</p><p className="text-[#42B883] mt-1">Healthy</p></div>
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-4"><div className="flex justify-between text-[#A9B7C9]"><span>Next Milestone</span><Clock className="w-4 h-4 text-[#C084FC]" /></div><p className="text-lg font-bold mt-2">14 Dec 2026</p><p className="text-[#A9B7C9] mt-1">Task Review</p></div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <h2 className="font-semibold text-sm">Research Timeline</h2>
                  <div className="flex justify-between"><span className="text-[#42B883]">● Prototype Complete ✓</span><span className="text-[#A9B7C9]">30 Nov</span></div>
                  <div className="flex justify-between"><span className="text-[#79C0FF]">● Pilot Study</span><span className="text-[#A9B7C9]">14 Dec</span></div>
                  <div className="flex justify-between"><span className="text-[#A9B7C9]">● Analysis</span><span className="text-[#A9B7C9]">28 Dec</span></div>
                  <div className="flex justify-between"><span className="text-[#A9B7C9]">● Report Draft</span><span className="text-[#A9B7C9]">15 Jan</span></div>
                </div>
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <div className="flex justify-between"><h2 className="font-semibold text-sm">Recent Activity</h2><button type="button" onClick={() => setTab("analytics")} className="text-[#79C0FF]">View all →</button></div>
                  <div className="flex justify-between"><span>New study completed – 92% task success</span><span className="text-[#A9B7C9]">2h ago</span></div>
                  <div className="flex justify-between"><span>Co-design feedback received</span><span className="text-[#A9B7C9]">5h ago</span></div>
                  <div className="flex justify-between"><span>Memory correction applied</span><span className="text-[#A9B7C9]">8h ago</span></div>
                  <div className="flex justify-between"><span>System health check passed</span><span className="text-[#A9B7C9]">12h ago</span></div>
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex justify-between"><h2 className="font-semibold text-sm">Live SQLite Study ({pseudo})</h2><span className="text-[#35C6D8] font-bold">{consentOk ? "GRANTED" : "PENDING"}</span></div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input value={projName} onChange={(e) => setProjName(e.target.value)} className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
                    <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
                  </div>
                  <p className="text-[#A9B7C9] font-mono break-all">Project: {projId || "None"} • Session ({sessState}): {sessId || "None"}</p>
                </div>
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Session Transition &amp; Boundary Evaluation</h2>
                  <div className="flex gap-2">
                    <select value={act} onChange={(e) => setAct(e.target.value)} className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700">{ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}</select>
                    <input value={note} onChange={(e) => setNote(e.target.value)} className="flex-1 px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
                    <button type="button" onClick={() => doTrans(act)} className="px-4 py-2 rounded-lg bg-[#35C6D8] text-[#070E1A] font-bold">Run Action</button>
                  </div>
                  <div className="flex gap-2">
                    <input value={cand} onChange={(e) => setCand(e.target.value)} className="flex-1 px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
                    <button type="button" onClick={evalBound} className="px-4 py-2 rounded-lg bg-[#162844] border border-slate-700 font-semibold">Evaluate</button>
                  </div>
                  <p className="text-[#A9B7C9] break-all">Boundary: <span className="text-white font-mono">{boundRes}</span></p>
                </div>
              </div>
            </>
          )}

          {tab === "companion" && (
            <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-4">
              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex justify-between items-center"><h1 className="text-lg font-bold">AI Companion Laboratory</h1><button type="button" onClick={() => { setChat((c) => [...c, { r: "companion", t: "Scripted simulation step executed." }]); setStep((s) => Math.min(4, s + 1)); }} className="px-3 py-1.5 rounded-lg bg-[#7C6CFF] text-white font-semibold">▶ Scripted Simulation</button></div>
                <div className="space-y-2 max-h-72 overflow-y-auto p-3 rounded-xl bg-[#0A1324] border border-slate-800">
                  {chat.map((m, i) => <div key={i} className={`p-3 rounded-xl max-w-[85%] ${m.r === "user" ? "ml-auto bg-[#2563EB]" : "bg-[#15243E]"}`}>{m.t}</div>)}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button type="button" onClick={() => doTrans("challenge", "Challenged")} className="py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold">🛡 Challenge</button>
                  <button type="button" onClick={() => doTrans("consent", "Corrected")} className="py-2 rounded-lg bg-[#2563EB] text-white font-semibold">✓ Correct</button>
                  <button type="button" onClick={() => doTrans("redirect", "Redirected")} className="py-2 rounded-lg bg-[#F59E0B] text-[#070E1A] font-bold">➔ Redirect</button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => doTrans("pause", "Paused")} className="py-2 rounded-lg bg-[#162844] border border-slate-700 font-semibold">❚❚ Pause</button>
                  <button type="button" onClick={() => doTrans("complete", "Ended")} className="py-2 rounded-lg bg-[#DC2626] text-white font-semibold">■ End</button>
                </div>
                <form onSubmit={(e) => { e.preventDefault(); if (!turnIn.trim()) return; setChat((c) => [...c, { r: "user", t: turnIn.trim() }, { r: "companion", t: `Evaluated under ${sessState}.` }]); setTurnIn(""); setStep((s) => Math.min(4, s + 1)); }} className="flex gap-2">
                  <input value={turnIn} onChange={(e) => setTurnIn(e.target.value)} placeholder="Send test turn..." className="flex-1 px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
                  <button type="submit" className="px-4 py-2 rounded-lg bg-[#35C6D8] text-[#070E1A] font-bold">Send</button>
                </form>
              </div>
              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Scenario Context</h2>
                <p className="text-[#A9B7C9]">Scenario: <strong className="text-white">Emotional Support</strong></p>
                <p className="text-[#A9B7C9]">Difficulty: <strong className="text-white">Medium</strong></p>
                <p className="text-[#A9B7C9]">Task: <strong className="text-white">Manage the AI response appropriately.</strong></p>
                <p className="text-[#79C0FF] font-mono">State: {sessState}</p>
                <div className="pt-2"><div className="flex justify-between mb-1"><span>Session Progress</span><span>{step} / 4</span></div><div className="h-2 rounded-full bg-[#0A1324]"><div className="h-full rounded-full bg-[#3B82F6]" style={{ width: `${(step / 4) * 100}%` }} /></div></div>
              </div>
            </div>
          )}

          {tab === "memory" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex justify-between"><h1 className="text-lg font-bold">Memory &amp; Control Lab</h1><span className="text-[#42B883] font-semibold">● Simulation Mode</span></div>
                <div className="p-3 rounded-xl bg-[#0A1324] border border-slate-800">{memTxt}</div>
                <div className="flex gap-2">
                  <input value={memCat} onChange={(e) => setMemCat(e.target.value)} className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
                  <button type="button" onClick={addMem} className="px-4 py-2 rounded-lg bg-[#35C6D8] text-[#070E1A] font-bold">Persist Memory</button>
                </div>
                <p className="text-[#A9B7C9] break-all">Response: <span className="text-white font-mono">{memRes}</span></p>
              </div>
              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Correction Workflow</h2>
                <textarea value={memPatch} onChange={(e) => setMemPatch(e.target.value)} rows={2} className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
                <input value={memId} onChange={(e) => setMemId(e.target.value)} placeholder="Memory ID" className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700 font-mono" />
                <div className="flex gap-2">
                  <button type="button" onClick={() => setMemPrev(memPatch.trim())} className="px-3 py-2 rounded-lg bg-[#162844] border border-slate-700">Preview Changes</button>
                  <button type="button" onClick={patchMem} className="px-4 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold">Apply Correction</button>
                </div>
                {memPrev && <p className="text-[#35C6D8]">Preview: {memPrev}</p>}
                <p className="p-2.5 rounded-lg bg-[#0D213B] text-[#B8D4F8] flex items-center gap-1.5"><Lock className="w-4 h-4 shrink-0" />Changes affect this simulation only and do not delete provider-held data.</p>
                <div className="flex gap-2">
                  <input value={protoId} onChange={(e) => setProtoId(e.target.value)} className="w-28 px-2 py-1.5 rounded bg-[#0A1324] border border-slate-700 font-mono" />
                  <input value={protoNote} onChange={(e) => setProtoNote(e.target.value)} className="flex-1 px-2 py-1.5 rounded bg-[#0A1324] border border-slate-700" />
                  <button type="button" onClick={patchProto} className="px-3 py-1.5 rounded bg-[#162844] border border-slate-700">Protocol Check</button>
                </div>
                <p className="text-[#A9B7C9] font-mono break-all">{protoRes}</p>
              </div>
            </div>
          )}

          {tab === "experiments" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center"><div><h1 className="text-xl font-bold">Experiment Studio</h1><p className="text-[#A9B7C9]">Design and run comparative studies</p></div><button type="button" onClick={bootstrap} className="px-4 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold flex items-center gap-1"><Plus className="w-4 h-4" />New Study</button></div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Study Configuration</h2>
                  <select value={protoVer} onChange={(e) => setProtoVer(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"><option value="v1.0 - Integrated Controls">v1.0 - Integrated Controls</option><option value="pv-1.0">pv-1.0</option></select>
                  <p className="text-[#A9B7C9]">✓ Conventional Interface • ✓ Integrated Controls • Understanding &amp; Control</p>
                </div>
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <h2 className="font-semibold text-sm">Study Lifecycle</h2>
                  <p className="text-[#42B883]">✓ Design Complete • ✓ Review Approved</p>
                  <div className="flex justify-between text-[#7C6CFF] font-semibold"><span>Running...</span><span>72%</span></div>
                  <div className="h-2 rounded-full bg-[#0A1324]"><div className="h-full w-[72%] rounded-full bg-[#7C6CFF]" /></div>
                  <p className="text-[#A9B7C9]">• Analysis Pending</p>
                </div>
              </div>
              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Record Task Score</h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input value={taskCode} onChange={(e) => setTaskCode(e.target.value)} className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
                  <input value={score} onChange={(e) => setScore(e.target.value)} className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
                  <input value={compStat} onChange={(e) => setCompStat(e.target.value)} className="px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
                  <button type="button" onClick={sendScore} className="px-4 py-2 rounded-lg bg-[#42B883] text-[#070E1A] font-bold">Record Score</button>
                </div>
                <p className="text-[#A9B7C9] font-mono break-all">{scoreRes}</p>
              </div>
            </div>
          )}

          {tab === "analytics" && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">Research Analytics</h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[["Comprehension", "92%", "↑ +6%"], ["Task Success", "87%", "↑ +5%"], ["Control Use", "76%", "↑ +4%"], ["Usability", "90%", "↑ +3%"]].map(([l, v, d]) => (
                  <div key={l} className="bg-[#101D34] border border-slate-800 rounded-xl p-4"><p className="text-[#A9B7C9]">{l}</p><p className="text-2xl font-bold mt-1">{v}</p><p className="text-[#42B883] mt-1">{d}</p></div>
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-[1.7fr_1fr] gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Performance Trend</h2>
                  <svg viewBox="0 0 400 110" className="w-full h-28 bg-[#0A1324] rounded-lg p-2">
                    <polyline fill="none" stroke="#38BDF8" strokeWidth="2.5" points="20,75 110,64 200,50 290,38 380,24" />
                    <polyline fill="none" stroke="#A855F7" strokeWidth="2.5" points="20,84 110,74 200,62 290,52 380,40" />
                  </svg>
                  <button type="button" onClick={loadAna} className="px-4 py-2 rounded-lg bg-[#35C6D8] text-[#070E1A] font-bold">Load Analytics Summary</button>
                  <p className="text-[#A9B7C9] font-mono break-all">{anaRes}</p>
                </div>
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Export Reports</h2>
                  <select value={expFmt} onChange={(e) => setExpFmt(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700"><option value="json">json</option><option value="csv">csv</option></select>
                  <button type="button" onClick={doExp} className="w-full py-2.5 rounded-lg bg-[#1D4ED8] text-white font-semibold flex items-center justify-center gap-2"><Download className="w-4 h-4" />Export Reports</button>
                  <p className="text-[#A9B7C9] font-mono break-all">{expRes}</p>
                </div>
              </div>
            </div>
          )}

          {tab === "codesign" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                <h1 className="text-lg font-bold">Citizen Co-Design Studio</h1>
                {props.map((p, i) => (
                  <button key={i} type="button" onClick={() => setSelProp(i)} className={`w-full text-left p-3 rounded-xl border flex justify-between items-center ${selProp === i ? "bg-[#162844] border-[#7C6CFF]" : "bg-[#0A1324] border-slate-800"}`}>
                    <div><p className="font-semibold">{p.title}</p><p className="text-[#A9B7C9]">Submitted by: Citizen Panel</p></div>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-[#42B883]">{p.st}</span>
                  </button>
                ))}
              </div>
              <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Proposal Details</h2>
                <p className="font-bold text-sm">{curP.title}</p>
                <p className="text-[#A9B7C9]">{curP.rat}</p>
                <form onSubmit={(e) => { e.preventDefault(); if (!newPropT.trim()) return; setProps((x) => [{ title: newPropT.trim(), st: "Proposed", rat: newPropR.trim() || "Co-design note." }, ...x]); setNewPropT(""); setNewPropR(""); setSelProp(0); }} className="space-y-2 pt-2 border-t border-slate-800">
                  <input value={newPropT} onChange={(e) => setNewPropT(e.target.value)} placeholder="New proposal title" className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
                  <input value={newPropR} onChange={(e) => setNewPropR(e.target.value)} placeholder="Rationale" className="w-full px-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" />
                  <button type="submit" className="px-4 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold">+ New Proposal</button>
                </form>
              </div>
            </div>
          )}

          {tab === "literature" && (
            <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-4">
              <h1 className="text-lg font-bold">Literature &amp; Evidence Hub</h1>
              <div className="flex gap-2">
                <div className="relative flex-1"><Search className="w-4 h-4 text-[#A9B7C9] absolute left-3 top-2.5" /><input value={litQ} onChange={(e) => setLitQ(e.target.value)} placeholder="Search by keyword, author or topic..." className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0A1324] border border-slate-700" /></div>
                <button type="button" className="px-4 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold">Search</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {[["All", "All (124)"], ["Key Papers", "Key Papers (42)"], ["Reviews", "Reviews (38)"], ["Reports", "Reports (44)"]].map(([k, l]) => (
                  <button key={k} type="button" onClick={() => setLitF(k as "All" | "Key Papers" | "Reviews" | "Reports")} className={`px-3 py-1.5 rounded-lg ${litF === k ? "bg-[#1D4ED8] text-white" : "bg-[#0A1324] border border-slate-700 text-[#A9B7C9]"}`}>{l}</button>
                ))}
              </div>
              <div className="space-y-2.5">
                {litList.map((d, i) => (
                  <div key={i} className="p-4 rounded-xl bg-[#0A1324] border border-slate-800 flex justify-between items-center gap-3">
                    <div><p className="font-bold text-sm">{d.t}</p><p className="text-[#A9B7C9]">{d.m}</p><div className="flex gap-1.5 mt-1.5">{d.tags.map((tg) => <span key={tg} className="px-2 py-0.5 rounded bg-[#162844] text-[#79C0FF]">{tg}</span>)}</div></div>
                    <button type="button" onClick={() => setStatus(`Details: ${d.t}`)} className="px-3 py-2 rounded-lg bg-[#7C6CFF] text-white font-semibold shrink-0">View Details →</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "governance" && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">Security &amp; Governance Centre</h1>
              <div className="flex flex-wrap gap-2">
                {([["access", "Access & Permissions", KeyRound], ["consent", "Consent", UserCheck], ["audit", "Audit Trail", History], ["repro", "Reproducibility", FileText]] as const).map(([id, l, Icon]) => (
                  <button key={id} type="button" onClick={() => setGovTab(id)} className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 ${govTab === id ? "bg-[#7C6CFF] text-white font-semibold" : "bg-[#101D34] border border-slate-800 text-[#A9B7C9]"}`}><Icon className="w-3.5 h-3.5" />{l}</button>
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-4">
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-2.5">
                  {govTab === "access" && [["Researcher", "Read/Write"], ["Reviewer", "Read Only"], ["Administrator", "Full Access"]].map(([r, p]) => <div key={r} className="flex justify-between p-3 rounded-lg bg-[#0A1324]"><span>{r}</span><strong className="text-[#79C0FF]">{p}</strong></div>)}
                  {govTab === "consent" && <p className="text-[#A9B7C9] flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#42B883]" />Pseudonym <strong className="text-white">{pseudo}</strong>: <strong className="text-[#35C6D8]">{consentOk ? "GRANTED" : "PENDING"}</strong></p>}
                  {govTab === "audit" && <p className="text-[#A9B7C9]">State: <strong className="text-white">{sessState}</strong> • {status}</p>}
                  {govTab === "repro" && <p className="text-[#A9B7C9] flex items-center gap-1.5"><AlertTriangle className="w-4 h-4 text-[#FBBF24]" />Deterministic evaluation separated from exploratory runs.</p>}
                </div>
                <div className="bg-[#101D34] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="font-semibold text-sm">Project Information</h2>
                  <div className="flex justify-between border-b border-slate-800 pb-1.5"><span className="text-[#A9B7C9]">Protocol Version</span><strong>v1.0</strong></div>
                  <div className="flex justify-between border-b border-slate-800 pb-1.5"><span className="text-[#A9B7C9]">Software Version</span><strong>1.0.0</strong></div>
                  <div className="flex justify-between"><span className="text-[#A9B7C9]">Data Retention</span><strong>5 years</strong></div>
                  <button type="button" onClick={doExp} className="w-full py-2.5 rounded-lg bg-[#162844] border border-slate-700 font-semibold flex items-center justify-center gap-2"><Download className="w-4 h-4" />Export Manifest</button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
