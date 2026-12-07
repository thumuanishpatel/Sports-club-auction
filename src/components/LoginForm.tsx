"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, Gavel, GraduationCap, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";

interface LoginFormProps {
  role: "ADMIN" | "HOUSE_CAPTAIN" | "STUDENT";
  title: string;
  subtitle: string;
  redirectTo: string;
  quickDemoHint?: Array<{ label: string; email: string; password: string }>;
}

export function LoginForm({
  role,
  title,
  subtitle,
  redirectTo,
  quickDemoHint,
}: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const Icon =
    role === "ADMIN" ? ShieldCheck : role === "HOUSE_CAPTAIN" ? Gavel : GraduationCap;

  async function submitLogin(loginEmail: string, loginPass: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPass,
          expectedRole: role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }
      window.location.assign(redirectTo);
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitLogin(email, password);
  }

  return (
    <div className="mx-auto max-w-md w-full">
      <div className="broadcast-card-gold rounded-3xl p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/20 to-sky-500/20 border border-amber-400/40">
            <Icon className="h-7 w-7 text-amber-400" />
          </div>
          <h1 className="font-display text-3xl font-extrabold text-white">{title}</h1>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@niatcdu.edu"
                className="w-full rounded-xl border border-white/15 bg-[#040917] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/15 bg-[#040917] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg hover:brightness-110 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign In to {role.replace("_", " ")} Portal
          </button>
        </form>

        {quickDemoHint && quickDemoHint.length > 0 && (
          <div className="border-t border-white/10 pt-4 space-y-2.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
              Seeded Development Accounts (Click to Autofill &amp; Sign In)
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {quickDemoHint.map((item) => (
                <button
                  key={item.email}
                  type="button"
                  onClick={() => {
                    setEmail(item.email);
                    setPassword(item.password);
                    submitLogin(item.email, item.password);
                  }}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-left text-[11px] text-slate-300 hover:bg-white/10 transition"
                >
                  <span className="font-semibold text-white">{item.label}</span>
                  <span className="font-mono text-slate-400">{item.email}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          {role === "STUDENT" ? (
            <Link href="/register" className="text-sky-400 hover:underline font-semibold">
              New Star Player? Register here
            </Link>
          ) : (
            <Link href="/login/student" className="hover:text-white">
              Student Login →
            </Link>
          )}
          <div className="flex gap-3">
            {role !== "HOUSE_CAPTAIN" && (
              <Link href="/login/captain" className="hover:text-amber-300">
                Captain
              </Link>
            )}
            {role !== "ADMIN" && (
              <Link href="/login/admin" className="hover:text-sky-300">
                Admin
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
