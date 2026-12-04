"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { api } from "@/lib/client-api";
import { Alert, btn, Field, inputCls } from "./ui";

export default function AuthForm({ mode }: { mode: "login" | "setup" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (mode === "setup" && password !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    try {
      await api(mode === "login" ? "/api/auth/login" : "/api/auth/setup", "POST", { name, email, password });
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-paper via-white to-brand-soft px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <img src="/logo-green.jpg" alt="ପ୍ରଜାମତ" className="mx-auto h-16 w-auto" />
          <p className="mt-3 text-sm font-semibold uppercase tracking-widest text-gray-400">Newsroom</p>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-gray-100 bg-white p-7 shadow-xl">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-brand">
              <Lock className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-bold">{mode === "login" ? "Staff sign in" : "Create the Super Admin"}</h1>
          </div>
          {mode === "setup" && (
            <Alert kind="info">First-time setup. This account will have full control of the website. You can add admins, publishers and writers later.</Alert>
          )}
          {error && <Alert kind="error">{error}</Alert>}
          {mode === "setup" && (
            <Field label="Full name">
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
            </Field>
          )}
          <Field label="Email">
            <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus={mode === "login"} autoComplete="username" />
          </Field>
          <Field label="Password" hint={mode === "setup" ? "At least 8 characters." : undefined}>
            <input
              type="password"
              className={inputCls}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          </Field>
          {mode === "setup" && (
            <Field label="Confirm password">
              <input type="password" className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
            </Field>
          )}
          <button className={`${btn.primary} w-full py-2.5`} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "login" ? "Sign in" : "Create account & continue"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-gray-500">
          <Link href="/" className="hover:text-brand">← Back to website</Link>
        </p>
      </div>
    </div>
  );
}
