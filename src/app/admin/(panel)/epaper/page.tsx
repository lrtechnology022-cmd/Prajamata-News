import type { Metadata } from "next";
import EpaperManager from "@/components/admin/EpaperManager";
import { requirePageUser } from "@/lib/auth";
import { listEpapers } from "@/lib/db";

export const metadata: Metadata = { title: "E-Paper" };

export default async function EpaperAdminPage() {
  await requirePageUser("epaper.manage");
  return <EpaperManager epapers={await listEpapers()} />;
}
