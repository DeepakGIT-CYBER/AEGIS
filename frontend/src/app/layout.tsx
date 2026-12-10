import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AEGIS — Citizen-Centred AI Research & Evaluation Platform",
  description: "Enterprise AI research, RAG trace inspection, SQLite auditability, and citizen control workbench.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#050b18] text-slate-100 antialiased">{children}</body>
    </html>
  );
}
