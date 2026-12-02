import type { Metadata } from "next";
import SettingsForm from "@/components/admin/SettingsForm";
import { requirePageUser } from "@/lib/auth";
import { getSettings } from "@/lib/db";

export const metadata: Metadata = { title: "Website settings" };

export default async function SettingsPage() {
  await requirePageUser("settings.manage");
  return <SettingsForm settings={await getSettings()} />;
}
