import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AEGIS 3.0.0 — Built by Deepak Reddy | AI Research & Governance Platform",
  description: "AEGIS is an independent AI research and governance platform designed and developed by Deepak Reddy. Explore its Next.js frontend, FastAPI backend, SQLite integration, memory controls, analytics, and governance workflows.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#050b18] text-slate-100 antialiased">{children}</body>
    </html>
  );
}
