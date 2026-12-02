import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { parseSession, SESSION_COOKIE, roleAtLeast } from "@treasury/skeleton/auth";
import type { Role } from "@treasury/skeleton/services";

export interface CurrentUser {
  uid: string;
  name: string;
  role: Role;
}

export async function currentUser(): Promise<CurrentUser | null> {
  const store = await cookies();
  const session = parseSession(store.get(SESSION_COOKIE)?.value);
  if (session === null) return null;
  return { uid: session.uid, name: session.name, role: session.role as Role };
}

/** Guard: redirects to /login or / when the role is insufficient. */
export async function requireRole(minimum: Role): Promise<CurrentUser> {
  const user = await currentUser();
  if (user === null) redirect("/login");
  if (!roleAtLeast(user.role, minimum)) redirect("/");
  return user;
}
