import type { Metadata } from "next";
import UserManager from "@/components/admin/UserManager";
import { requirePageUser, toPublicUser } from "@/lib/auth";
import { listUsers } from "@/lib/db";
import { manageableRoles } from "@/lib/roles";

export const metadata: Metadata = { title: "Staff & roles" };

const ORDER = { super_admin: 0, admin: 1, publisher: 2, writer: 3 };

export default async function UsersPage() {
  const me = await requirePageUser("user.manage");
  const users = (await listUsers()).map(toPublicUser).sort((a, b) => ORDER[a.role] - ORDER[b.role] || a.name.localeCompare(b.name));
  return <UserManager users={users} meId={me.id} roles={manageableRoles(me.role)} />;
}
