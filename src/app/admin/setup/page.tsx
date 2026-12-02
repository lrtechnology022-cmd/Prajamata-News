import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AuthForm from "@/components/admin/AuthForm";
import { listUsers } from "@/lib/db";

export const metadata: Metadata = { title: "First-time setup", robots: { index: false } };

export default async function SetupPage() {
  await connection();
  if ((await listUsers()).length > 0) redirect("/admin/login");
  return <AuthForm mode="setup" />;
}
