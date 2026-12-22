import Link from "next/link";

const links = [
  { label: "Open the live application", href: "https://aegis-web-ienf.onrender.com/" },
  { label: "Explore the API reference", href: "https://aegis-api-yxtu.onrender.com/docs" },
  { label: "View the source repository", href: "https://github.com/DeepakGIT-CYBER/AEGIS" },
];

const areas = [
  ["Companion Lab", "Explore AI-companion scenarios, interaction controls, and observable behaviour."],
  ["Memory & Control", "Inspect and revise stored memory state through explicit control workflows."],
  ["Experiment Studio", "Organise research-oriented scenarios and evaluation protocols."],
  ["Analytics", "Review recorded measures and export available evaluation summaries."],
  ["Co-Design", "Capture proposals and make stakeholder feedback visible."],
  ["Governance", "Explore consent, access, audit, and reproducibility-oriented workflows."],
];

export const metadata = {
  title: "About AEGIS | Deepak Reddy",
  description:
    "AEGIS is an independent citizen-centred AI research and evaluation prototype created and developed by Deepak Reddy.",
};

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#050b18] px-5 py-12 text-slate-100 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <Link href="/" className="text-sm font-semibold tracking-[0.28em] text-cyan-300">
            AEGIS
          </Link>
          <Link href="/" className="text-sm text-slate-300 transition hover:text-white">
            Open the workbench →
          </Link>
        </header>

        <section className="grid gap-10 py-16 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-cyan-300">
              Independent AI research project · Version 3.0.0 release candidate
            </p>
            <h1 className="max-w-4xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
              Building AI systems that people can understand, question, and control.
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-slate-300">
              AEGIS is a citizen-centred AI research and evaluation workbench exploring
              human agency, editable conversational memory, transparent interaction
              controls, and accountable AI-companion experiences.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {links.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-cyan-300/30 bg-cyan-300/10 px-5 py-3 text-sm font-medium text-cyan-100 transition hover:bg-cyan-300/20"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>

          <aside className="rounded-3xl border border-white/10 bg-white/[0.04] p-7">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
              Creator & developer
            </p>
            <h2 className="mt-3 text-3xl font-semibold">Deepak Reddy</h2>
            <p className="mt-3 leading-7 text-slate-300">
              Independent software and research-prototyping project.
            </p>
            <a
              href="https://github.com/DeepakGIT-CYBER"
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex text-sm font-medium text-cyan-300 hover:text-cyan-200"
            >
              GitHub profile ↗
            </a>
          </aside>
        </section>

        <section className="border-t border-white/10 py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300">
            Research direction
          </p>
          <h2 className="mt-3 text-3xl font-semibold">Human agency as a design requirement.</h2>
          <p className="mt-5 max-w-4xl leading-8 text-slate-300">
            AEGIS investigates how people can recognise problematic AI-companion
            behaviour, understand what information is retained, correct stored
            information, and make meaningful choices about system interactions.
            The goal is to make these questions observable and testable through
            documented research workflows—not to claim that the problem is already solved.
          </p>
        </section>

        <section className="py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300">
            Workbench
          </p>
          <h2 className="mt-3 text-3xl font-semibold">One research environment. Connected workflows.</h2>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {areas.map(([title, description]) => (
              <article key={title} className="rounded-2xl border border-white/10 bg-white/[0.035] p-6">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-300">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="grid gap-8 border-t border-white/10 py-12 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300">
              Technology
            </p>
            <h2 className="mt-3 text-2xl font-semibold">A web application with a Python API.</h2>
            <p className="mt-4 leading-7 text-slate-300">
              The current codebase uses Next.js, React, TypeScript, FastAPI, and SQLite,
              with an optional Ollama-compatible local model integration. The deployed
              configuration and enabled integrations may differ from a local setup.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300">
              Project status
            </p>
            <h2 className="mt-3 text-2xl font-semibold">An evolving research prototype.</h2>
            <p className="mt-4 leading-7 text-slate-300">
              AEGIS is not yet a production-ready or independently validated AI-governance
              product. Authentication, durable storage, AI-grounding, security controls,
              and end-to-end evaluation remain areas for implementation and verification.
              Please do not submit confidential or identifiable research data to the public demo.
            </p>
          </div>
        </section>

        <footer className="flex flex-col gap-3 border-t border-white/10 pt-7 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <span>AEGIS · Created and developed by Deepak Reddy</span>
          <a
            href="https://github.com/DeepakGIT-CYBER/AEGIS"
            target="_blank"
            rel="noreferrer"
            className="hover:text-cyan-300"
          >
            Source code and project history ↗
          </a>
        </footer>
      </div>
    </main>
  );
}
