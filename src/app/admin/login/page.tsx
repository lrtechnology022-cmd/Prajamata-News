import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import AuthForm from "@/components/admin/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { listUsers } from "@/lib/db";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

export default async function LoginPage() {
  await connection();
  if ((await listUsers()).length === 0) redirect("/admin/setup");
  if (await getCurrentUser()) redirect("/admin");
  return <AuthForm mode="login" />;
}
