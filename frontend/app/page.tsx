import Link from "next/link";
import { getSession } from "./lib/session";
import { logoutAction } from "./actions/auth";

const FEATURES = [
  {
    icon: "🧬",
    label: "RAPTOR Tree Retrieval",
    desc: "Hierarchical document traversal for precise multi-level evidence extraction",
    accent: "text-blue-600",
    bg: "bg-blue-50",
    border: "border-blue-100",
  },
  {
    icon: "🤖",
    label: "Agentic AI Pipeline",
    desc: "Multi-step reasoning with real-time streaming thought process",
    accent: "text-violet-600",
    bg: "bg-violet-50",
    border: "border-violet-100",
  },
  {
    icon: "🔬",
    label: "Cohort Builder",
    desc: "SQL-level patient filtering with demographic analytics and CSV export",
    accent: "text-emerald-600",
    bg: "bg-emerald-50",
    border: "border-emerald-100",
  },
  {
    icon: "📎",
    label: "Citation Grounding",
    desc: "Every finding traced to exact source quotes and page numbers",
    accent: "text-amber-600",
    bg: "bg-amber-50",
    border: "border-amber-100",
  },
];

export default async function RootPage() {
  const session = await getSession();

  return (
    <div className="min-h-screen bg-white">
      {/* Thin brand bar */}
      <div
        className="h-1 w-full"
        style={{
          background: "linear-gradient(90deg, #1565C0, #6366f1, #1565C0)",
        }}
      />

      {/* Light wash behind hero */}
      <div className="absolute top-0 left-0 right-0 h-[520px] bg-gradient-to-b from-slate-50 to-white pointer-events-none" />

      <main className="relative mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-16 sm:px-10 lg:px-16 gap-14">
        {/* ── Hero ── */}
        <section className="text-center flex flex-col items-center gap-5">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#1565C0]/8 border border-[#1565C0]/15 text-[#1565C0] text-xs font-bold uppercase tracking-widest">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1565C0] animate-pulse" />
            Agentic Medical Intelligence
          </div>

          <h1 className="text-5xl sm:text-[68px] font-black tracking-tight leading-[1.05] text-slate-900">
            Vortex Health{" "}
            <span
              className="inline-block"
              style={{
                background:
                  "linear-gradient(135deg, #1565C0 0%, #6366f1 60%, #1565C0 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Intelligence
            </span>
          </h1>

          <p className="max-w-2xl text-base sm:text-lg leading-7 text-slate-500">
            AI-powered clinical research and diagnosis platform. Upload medical
            documents, run agentic multi-step queries, build patient cohorts,
            and trace every finding to its exact source.
          </p>

          {/* Signed-in greeting */}
          {session && (
            <p className="text-sm text-slate-500">
              Welcome back,{" "}
              <span className="font-semibold text-slate-800">
                {session.name}
              </span>
            </p>
          )}
        </section>

        {/* ── Feature pills ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {FEATURES.map((f) => (
            <div
              key={f.label}
              className={`rounded-2xl border ${f.border} ${f.bg} p-5 flex flex-col gap-2.5 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5`}
            >
              <span className="text-2xl">{f.icon}</span>
              <p className={`text-sm font-bold ${f.accent} leading-snug`}>
                {f.label}
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Doctor — shown to doctor + both, or when not logged in */}
          {(!session ||
            session.role === "doctor" ||
            session.role === "both") && (
            <article className="group relative rounded-3xl border border-slate-200 bg-white shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden">
              <div className="h-1 w-full bbg-linear-to-r from-[#1565C0] to-indigo-500" />
              <div className="p-8 flex flex-col gap-5">
                <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-blue-50 opacity-60 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-3xl">
                    🩺
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-900">
                      Doctor
                    </h2>
                    <p className="text-xs text-slate-400 font-medium">
                      Clinical Diagnosis Workspace
                    </p>
                  </div>
                </div>
                <p className="text-sm leading-6 text-slate-600">
                  Run AI-powered patient assessments, analyze symptoms with
                  document context, and get ranked differential diagnoses with
                  confidence scores in real time.
                </p>
                <ul className="flex flex-col gap-2">
                  {[
                    "Agentic diagnosis with multi-tool reasoning",
                    "Image analysis (skin conditions, X-rays)",
                    "Full patient history & longitudinal tracking",
                  ].map((t) => (
                    <li
                      key={t}
                      className="flex items-center gap-2.5 text-xs text-slate-500"
                    >
                      <span className="w-4 h-4 rounded-full bg-[#1565C0]/10 border border-[#1565C0]/20 flex items-center justify-center text-[#1565C0] shrink-0 text-[10px]">
                        ✓
                      </span>
                      {t}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/home"
                  className="relative mt-auto inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition-all duration-200 hover:shadow-lg hover:shadow-blue-500/30 active:scale-[0.98]"
                  style={{
                    background:
                      "linear-gradient(135deg, #1A6DC8 0%, #1565C0 100%)",
                  }}
                >
                  Enter Doctor Workspace
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M13 7l5 5m0 0l-5 5m5-5H6"
                    />
                  </svg>
                </Link>
              </div>
            </article>
          )}

          {/* Researcher — shown to researcher + both, or when not logged in */}
          {(!session ||
            session.role === "researcher" ||
            session.role === "both") && (
            <article className="group relative rounded-3xl border border-slate-200 bg-white shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-indigo-500 to-emerald-500" />
              <div className="p-8 flex flex-col gap-5">
                <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-indigo-50 opacity-60 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-3xl">
                    🔬
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-900">
                      Researcher
                    </h2>
                    <p className="text-xs text-slate-400 font-medium">
                      Clinical Research Workspace
                    </p>
                  </div>
                </div>
                <p className="text-sm leading-6 text-slate-600">
                  Upload clinical documents, run multi-document agentic queries,
                  build patient cohorts with advanced filter criteria, and
                  export citation-grounded findings.
                </p>
                <ul className="flex flex-col gap-2">
                  {[
                    "RAPTOR tree traversal with live streaming",
                    "Cohort builder with demographic analytics",
                    "Citation viewer with source grounding",
                  ].map((t) => (
                    <li
                      key={t}
                      className="flex items-center gap-2.5 text-xs text-slate-500"
                    >
                      <span className="w-4 h-4 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-500 shrink-0 text-[10px]">
                        ✓
                      </span>
                      {t}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/research"
                  className="relative mt-auto inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-slate-800 shadow-sm transition-all duration-200 hover:bg-slate-50 hover:border-slate-300 hover:shadow-md active:scale-[0.98]"
                >
                  Enter Research Workspace
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M13 7l5 5m0 0l-5 5m5-5H6"
                    />
                  </svg>
                </Link>
              </div>
            </article>
          )}
        </div>

        {/* Auth links */}
        <div className="text-center">
          {session ? (
            <form action={logoutAction}>
              <button
                type="submit"
                className="text-sm text-slate-400 hover:text-slate-600 transition-colors"
              >
                Sign out
              </button>
            </form>
          ) : (
            <p className="text-sm text-slate-500">
              <Link
                href="/login"
                className="text-[#1565C0] font-semibold hover:underline"
              >
                Sign in
              </Link>
              {" · "}
              <Link
                href="/register"
                className="text-[#1565C0] font-semibold hover:underline"
              >
                Create account
              </Link>
            </p>
          )}
        </div>

        <p className="text-center text-xs text-slate-400">
          Powered by RAPTOR hierarchical retrieval · Gemma 4 26B · Real-time SSE
          streaming
        </p>
      </main>
    </div>
  );
}
