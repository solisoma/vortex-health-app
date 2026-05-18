"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { registerAction } from "../actions/auth";

const ROLES = [
  {
    value: "doctor",
    icon: "🩺",
    label: "Doctor",
    desc: "AI diagnosis, image analysis, patient records",
    accent: "border-blue-400 bg-blue-50",
    check: "bg-[#1565C0]",
  },
  {
    value: "researcher",
    icon: "🔬",
    label: "Researcher",
    desc: "Document analysis, cohort builder, citation viewer",
    accent: "border-indigo-400 bg-indigo-50",
    check: "bg-indigo-600",
  },
  {
    value: "both",
    icon: "⚕️",
    label: "Both",
    desc: "Full access to all workspaces",
    accent: "border-emerald-400 bg-emerald-50",
    check: "bg-emerald-600",
  },
] as const;

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full py-3 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-60 disabled:cursor-not-allowed"
      style={{ background: "linear-gradient(135deg, #1A6DC8, #1565C0)" }}
    >
      {pending ? "Creating account…" : "Create Account"}
    </button>
  );
}

export default function RegisterPage() {
  const [state, action] = useActionState(registerAction, null);
  const [selectedRole, setSelectedRole] = useState<string>("researcher");

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#1565C0] shadow-lg shadow-blue-500/30 mb-4">
            <span className="text-2xl">🏥</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900">Create your account</h1>
          <p className="text-sm text-slate-500 mt-1">Join Vortex Health Intelligence</p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
          <form action={action} className="flex flex-col gap-5">
            {state?.error && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
                {state.error}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Full Name</label>
              <input
                name="name"
                type="text"
                required
                autoComplete="name"
                placeholder="Dr. Jane Smith"
                className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 placeholder:text-slate-400 outline-none focus:border-[#1565C0] focus:bg-white focus:ring-2 focus:ring-[#1565C0]/10 transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Email</label>
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 placeholder:text-slate-400 outline-none focus:border-[#1565C0] focus:bg-white focus:ring-2 focus:ring-[#1565C0]/10 transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Password</label>
              <input
                name="password"
                type="password"
                required
                autoComplete="new-password"
                placeholder="Min. 6 characters"
                className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 placeholder:text-slate-400 outline-none focus:border-[#1565C0] focus:bg-white focus:ring-2 focus:ring-[#1565C0]/10 transition-all"
              />
            </div>

            {/* Role picker */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">I am a…</label>
              <input type="hidden" name="role" value={selectedRole} />
              <div className="grid grid-cols-3 gap-2">
                {ROLES.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setSelectedRole(r.value)}
                    className={`relative flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-center transition-all ${
                      selectedRole === r.value
                        ? r.accent
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    {selectedRole === r.value && (
                      <span className={`absolute top-1.5 right-1.5 w-4 h-4 rounded-full ${r.check} flex items-center justify-center`}>
                        <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </span>
                    )}
                    <span className="text-xl">{r.icon}</span>
                    <span className="text-xs font-bold text-slate-700">{r.label}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-400 text-center">
                {ROLES.find((r) => r.value === selectedRole)?.desc}
              </p>
            </div>

            <SubmitButton />
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Already have an account?{" "}
            <Link href="/login" className="text-[#1565C0] font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
