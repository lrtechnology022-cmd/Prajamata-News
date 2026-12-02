import type { Metadata } from "next";
import ProfileForm from "@/components/admin/ProfileForm";
import { requirePageUser, toPublicUser } from "@/lib/auth";

export const metadata: Metadata = { title: "My profile" };

export default async function ProfilePage() {
  const user = await requirePageUser();
  return <ProfileForm user={toPublicUser(user)} />;
}
