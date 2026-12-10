"use client";

import React, { useEffect, useState } from "react";
import { RefreshCw, ShieldCheck, Activity } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

export default function AegisPage() {
  const [apiReady, setApiReady] = useState(false);
  const [projectName, setProjectName] = useState("CCAI Safer Digital Futures Study");
  const [pseudonym, setPseudonym] = useState("PS-101");
  const [projectId, setProjectId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [sessionState, setSessionState] = useState("CREATED");
  const [consentGranted, setConsentGranted] = useState(false);
  const [status, setStatus] = useState("Ready. Click Bootstrap Live Study (SQLite) to persist in SQLite.");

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
    const headers = {
      "Content-Type": "application/json",
      "X-Actor-Id": "res-01",
      "X-Actor-Role": "researcher",
    };

    try {
      const pRes = await fetch(`${API_BASE}/api/v1/projects`, {
        method: "POST",
        headers,
        body: JSON.stringify({ name: projectName, description: "AEGIS local SQLite study" }),
      });
      if (!pRes.ok) {
        setStatus(`Project creation failed (${pRes.status})`);
        return;
      }
      const proj = await pRes.json();
      setProjectId(proj.id);

      await fetch(`${API_BASE}/api/v1/consents`, {
        method: "POST",
        headers,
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
        headers,
        body: JSON.stringify({ project_id: proj.id, pseudonym_code: pseudonym }),
      });
      if (sRes.ok) {
        const sess = await sRes.json();
        setSessionId(sess.id);
        setSessionState(sess.state);
      }

      setStatus(`Live SQLite study ready • Project ${proj.id.slice(0, 8)} • Consent GRANTED`);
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

      <div className="bg-[#17263B] border border-slate-800 rounded-xl p-5 space-y-3 text-xs max-w-xl">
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
    </div>
  );
}