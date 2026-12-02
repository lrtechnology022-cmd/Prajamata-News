import type { Metadata } from "next";
import Sidebar from "@/components/admin/Sidebar";
import { requirePageUser, toPublicUser } from "@/lib/auth";
import { listArticles } from "@/lib/db";
import { can } from "@/lib/roles";

export const metadata: Metadata = { title: { default: "Newsroom", template: "%s · Prajamata Newsroom" }, robots: { index: false } };

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const user = await requirePageUser();
  const pending = can(user.role, "article.publish") ? (await listArticles()).filter((a) => a.status === "pending").length : 0;
  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar user={toPublicUser(user)} pending={pending} />
      <div className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">{children}</div>
      </div>
    </div>
  );
}
