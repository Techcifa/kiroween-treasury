import type { Role } from "../services/repository";

export const ROLE_ORDER: Readonly<Record<Role, number>> = {
  VIEWER: 0,
  MEMBER: 1,
  OWNER: 2,
};

/** True when `role` satisfies `minimum`. */
export function roleAtLeast(role: Role, minimum: Role): boolean {
  return ROLE_ORDER[role] >= ROLE_ORDER[minimum];
}

export const SESSION_COOKIE = "treasury_session";
