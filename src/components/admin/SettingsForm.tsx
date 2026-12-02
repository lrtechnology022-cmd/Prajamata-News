"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { api } from "@/lib/client-api";
import type { Settings } from "@/lib/types";
import { Alert, btn, Card, Field, inputCls, PageHeader } from "./ui";

const GROUPS: { title: string; fields: { key: keyof Settings; label: string; hint?: string; long?: boolean }[] }[] = [
  {
    title: "Newspaper",
    fields: [
      { key: "siteName", label: "Name (Odia)" },
      { key: "siteNameEn", label: "Name (English)" },
      { key: "tagline", label: "Tagline", hint: "Shown next to the logo." },
      { key: "about", label: "About the newspaper", hint: "Shown in the footer and the About page.", long: true },
      { key: "tickerText", label: "Extra ticker message", hint: "Optional line shown first in the breaking-news ticker (e.g. an announcement)." },
    ],
  },
  {
    title: "Contact",
    fields: [
      { key: "address", label: "Office address", long: true },
      { key: "phone", label: "Phone" },
      { key: "email", label: "Email" },
      { key: "whatsapp", label: "WhatsApp number", hint: "With country code, e.g. 91XXXXXXXXXX" },
    ],
  },
  {
    title: "Social media links",
    fields: [
      { key: "facebook", label: "Facebook page" },
      { key: "youtube", label: "YouTube channel" },
      { key: "twitter", label: "X (Twitter)" },
      { key: "instagram", label: "Instagram" },
    ],
  },
];

export default function SettingsForm({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [s, setS] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api("/api/admin/settings", "PUT", s);
      setMsg({ kind: "success", text: "Saved. The website is updated." });
      router.refresh();
    } catch (err) {
      setMsg({ kind: "error", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save}>
      <PageHeader title="Website settings" sub="Name, contact details and social links shown on the website.">
        <button className={btn.primary} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </button>
      </PageHeader>
      {msg && (
        <div className="mb-4">
          <Alert kind={msg.kind}>{msg.text}</Alert>
        </div>
      )}
      <div className="space-y-6">
        {GROUPS.map((g) => (
          <Card key={g.title}>
            <h2 className="mb-4 font-bold">{g.title}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {g.fields.map((f) => (
                <div key={f.key} className={f.long ? "md:col-span-2" : ""}>
                  <Field label={f.label} hint={f.hint}>
                    {f.long ? (
                      <textarea rows={3} className={inputCls} value={s[f.key]} onChange={(e) => setS({ ...s, [f.key]: e.target.value })} />
                    ) : (
                      <input className={inputCls} value={s[f.key]} onChange={(e) => setS({ ...s, [f.key]: e.target.value })} />
                    )}
                  </Field>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </form>
  );
}
