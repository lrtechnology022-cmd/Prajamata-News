"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { api } from "@/lib/client-api";
import { ROLE_LABELS } from "@/lib/roles";
import type { PublicUser } from "@/lib/types";
import { Alert, btn, Card, Field, inputCls, PageHeader } from "./ui";

export default function ProfileForm({ user }: { user: PublicUser }) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (newPassword && newPassword !== confirm) return setMsg({ kind: "error", text: "New passwords do not match." });
    setBusy(true);
    try {
      await api("/api/admin/profile", "PATCH", { name, currentPassword, newPassword: newPassword || undefined });
      setMsg({ kind: "success", text: newPassword ? "Profile and password updated." : "Profile updated." });
      setCurrent("");
      setNew("");
      setConfirm("");
      router.refresh();
    } catch (err) {
      setMsg({ kind: "error", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="My profile" sub={`${user.email} · ${ROLE_LABELS[user.role]}`} />
      <Card className="max-w-xl">
        <form onSubmit={save} className="space-y-4">
          {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
          <Field label="Name (shown as the writer of your news)">
            <input required className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <div className="border-t border-gray-100 pt-4">
            <p className="mb-3 text-sm font-semibold">Change password (optional)</p>
            <div className="space-y-3">
              <Field label="Current password">
                <input type="password" className={inputCls} value={currentPassword} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
              </Field>
              <Field label="New password" hint="At least 8 characters.">
                <input type="password" className={inputCls} value={newPassword} onChange={(e) => setNew(e.target.value)} autoComplete="new-password" />
              </Field>
              <Field label="Confirm new password">
                <input type="password" className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
              </Field>
            </div>
          </div>
          <button className={btn.primary} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
          </button>
        </form>
      </Card>
    </>
  );
}
