"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, Loader2, Trash2, UserPlus } from "lucide-react";
import { api } from "@/lib/client-api";
import { formatDateEn } from "@/lib/format";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/roles";
import type { PublicUser, Role } from "@/lib/types";
import { Alert, btn, Card, Field, inputCls, PageHeader } from "./ui";

const ROLE_COLORS: Record<Role, string> = {
  super_admin: "bg-purple-100 text-purple-800",
  admin: "bg-blue-100 text-blue-800",
  publisher: "bg-emerald-100 text-emerald-800",
  writer: "bg-amber-100 text-amber-800",
};

export default function UserManager({ users, meId, roles }: { users: PublicUser[]; meId: string; roles: Role[] }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", role: roles[roles.length - 1], password: "" });
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("new");
    setMsg(null);
    try {
      await api("/api/admin/users", "POST", form);
      setMsg({ kind: "success", text: `${form.name} can now sign in with ${form.email}. Share the password with them privately.` });
      setForm({ ...form, name: "", email: "", password: "" });
      router.refresh();
    } catch (err) {
      setMsg({ kind: "error", text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const patch = async (u: PublicUser, body: Record<string, unknown>) => {
    setBusy(u.id);
    try {
      await api(`/api/admin/users/${u.id}`, "PATCH", body);
      router.refresh();
    } catch (err) {
      window.alert((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const resetPassword = (u: PublicUser) => {
    const pw = window.prompt(`New password for ${u.name} (at least 8 characters)`);
    if (pw) patch(u, { password: pw });
  };

  const remove = async (u: PublicUser) => {
    if (!window.confirm(`Remove ${u.name}? Their news stays on the website.`)) return;
    setBusy(u.id);
    try {
      await api(`/api/admin/users/${u.id}`, "DELETE");
      router.refresh();
    } catch (err) {
      window.alert((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader title="Staff & roles" sub="Add people to the newsroom and choose what each one can do." />

      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
          <div key={r} className="rounded-xl border border-gray-200 bg-white p-4 text-sm shadow-sm">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${ROLE_COLORS[r]}`}>{ROLE_LABELS[r]}</span>
            <p className="mt-2 text-gray-600">{ROLE_DESCRIPTIONS[r]}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <ul className="divide-y divide-gray-100">
            {users.map((u) => {
              const editable = u.id !== meId && roles.includes(u.role);
              return (
                <li key={u.id} className={`flex flex-wrap items-center gap-3 p-4 ${u.active ? "" : "bg-gray-50 opacity-70"}`}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-bold text-white">
                    {u.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {u.name} {u.id === meId && <span className="text-xs font-normal text-gray-500">(you)</span>}
                      {!u.active && <span className="ml-2 text-xs font-normal text-red-600">disabled</span>}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {u.email} · added <span suppressHydrationWarning>{formatDateEn(u.createdAt)}</span>
                    </p>
                  </div>
                  {editable ? (
                    <select
                      value={u.role}
                      disabled={busy === u.id}
                      onChange={(e) => patch(u, { role: e.target.value })}
                      className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
                    >
                      {roles.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${ROLE_COLORS[u.role]}`}>{ROLE_LABELS[u.role]}</span>
                  )}
                  {editable && (
                    <div className="flex gap-1">
                      {busy === u.id && <Loader2 className="m-2 h-4 w-4 animate-spin text-gray-400" />}
                      <button className={`${btn.ghost} px-2.5 text-xs`} onClick={() => patch(u, { active: !u.active })} disabled={!!busy}>
                        {u.active ? "Disable" : "Enable"}
                      </button>
                      <button className={`${btn.ghost} px-2.5`} title="Set new password" onClick={() => resetPassword(u)} disabled={!!busy}>
                        <KeyRound className="h-4 w-4" />
                      </button>
                      <button className={`${btn.danger} px-2.5`} title="Remove" onClick={() => remove(u)} disabled={!!busy}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <Card className="self-start">
          <h2 className="mb-4 flex items-center gap-2 font-bold">
            <UserPlus className="h-4 w-4 text-brand" /> Add staff member
          </h2>
          <form onSubmit={create} className="space-y-3">
            {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
            <Field label="Name">
              <input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Email (used to sign in)">
              <input required type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Role">
              <select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Password" hint="At least 8 characters. They can change it in 'My profile'.">
              <input
                required
                minLength={8}
                className={inputCls}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="new-password"
              />
            </Field>
            <button className={`${btn.primary} w-full`} disabled={busy === "new"}>
              {busy === "new" && <Loader2 className="h-4 w-4 animate-spin" />} Add
            </button>
          </form>
        </Card>
      </div>
    </>
  );
}
