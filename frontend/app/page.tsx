"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

const TRANSITION_DELAY = 220;

export default function RootPage() {
  const router = useRouter();
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (!nextPath) return;

    const timeout = window.setTimeout(() => {
      router.push(nextPath);
    }, TRANSITION_DELAY);

    return () => window.clearTimeout(timeout);
  }, [nextPath, router]);

  const handleNavigation = (
    href: string,
    event: MouseEvent<HTMLAnchorElement>,
  ) => {
    event.preventDefault();
    if (isExiting) return;

    setIsExiting(true);
    setNextPath(href);
  };

  return (
    <div
      className={`min-h-screen bg-page-bg text-slate-900 transition-all duration-300 ease-out ${
        isExiting ? "opacity-0 scale-95" : "opacity-100"
      }`}
    >
      <main className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-14 sm:px-10 lg:px-16">
        <section className="mx-auto w-full max-w-3xl text-center">
          <p className="text-sm uppercase tracking-[0.35em] text-primary/80">
            Vortex Health
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
            Choose your workspace
          </h1>
          <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">
            Access the right tools for clinical care or research in a single,
            easy-to-use portal.
          </p>
        </section>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <article className="rounded-[2rem] border border-slate-200 bg-white/90 p-8 shadow-lg shadow-slate-200/50 transition hover:-translate-y-1 hover:shadow-slate-300/60">
            <div className="flex flex-col gap-4">
              <h2 className="text-2xl font-semibold text-primary">Doctor</h2>
              <p className="text-sm leading-6 text-slate-600">
                Review patient records, run assessments, and collaborate on care
                plans with clinical-grade workflows.
              </p>
              <Link
                className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-btn-blue px-6 py-4 text-base font-semibold text-white shadow-md transition duration-200 hover:bg-nav-blue active:scale-[0.98]"
                href="/home"
                onClick={(event) => handleNavigation("/home", event)}
              >
                Enter Doctor Workspace
              </Link>
            </div>
          </article>

          <article className="rounded-[2rem] border border-slate-200 bg-white/90 p-8 shadow-lg shadow-slate-200/50 transition hover:-translate-y-1 hover:shadow-slate-300/60">
            <div className="flex flex-col gap-4">
              <h2 className="text-2xl font-semibold text-primary">
                Researcher
              </h2>
              <p className="text-sm leading-6 text-slate-600">
                Explore insights, analyze datasets, and build evidence-backed
                research from your clinical data.
              </p>
              <Link
                className="mt-6 inline-flex w-full items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 py-4 text-base font-semibold text-slate-900 shadow-sm transition duration-200 hover:bg-slate-50 active:scale-[0.98]"
                href="/research"
                onClick={(event) => handleNavigation("/research", event)}
              >
                Enter Research Workspace
              </Link>
            </div>
          </article>
        </div>
      </main>
    </div>
  );
}
