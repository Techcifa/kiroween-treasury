"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyPassword, createSession, serializeSession, SESSION_COOKIE } from "@treasury/skeleton/auth";
import { treasury, repo } from "./db";
import { currentUser } from "./session";
import { CATEGORIES, PAYEES, POTS } from "./rules.config";

export async function login(prevState: string | null, formData: FormData): Promise<string | null> {
  const name = String(formData.get("name") ?? "");
  const password = String(formData.get("password") ?? "");
  const user = await repo.getUserByName(name);
  if (user === null || !verifyPassword(password, user.passwordHash)) {
    return "Wrong username or password.";
  }
  const session = createSession({ id: user.id, role: user.role as "OWNER" | "MEMBER" | "VIEWER", name: user.name });
  const store = await cookies();
  store.set(SESSION_COOKIE, serializeSession(session), { httpOnly: true, sameSite: "lax", path: "/" });
  redirect("/");
}

export async function logout(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}

export async function requestPayout(prevState: string | null, formData: FormData): Promise<string | null> {
  const user = await currentUser();
  if (user === null) return "Not logged in.";
  const potId = String(formData.get("potId") ?? "");
  const amountStr = String(formData.get("amount") ?? "");
  const payee = String(formData.get("payee") ?? "");
  const note = String(formData.get("note") ?? "");
  const categoryRaw = String(formData.get("category") ?? "");
  if (!potId || !amountStr || !payee) return "Missing required fields.";
  const amount = Math.round(parseFloat(amountStr) * 100);
  if (!Number.isSafeInteger(amount) || amount <= 0) return "Invalid amount.";
  const allowedCategories = CATEGORIES[potId] ?? [];
  const category = allowedCategories.includes(categoryRaw) ? categoryRaw : (allowedCategories[0] ?? "misc");
  const { request, evaluation } = await treasury.requestPayment({
    requestedById: user.uid,
    potId,
    amountMinor: amount,
    category,
    payee,
    note,
  });
  revalidatePath("/");
  if (request.status === "BLOCKED") {
    return `Blocked: ${evaluation.violations.map((v) => v.message).join(" | ")}`;
  }
  if (evaluation.requiredApprovals > 0) {
    return `Payout requested. Needs ${evaluation.requiredApprovals} approval(s).`;
  }
  return null;
}

export async function recordDonation(prevState: string | null, formData: FormData): Promise<string | null> {
  const user = await currentUser();
  if (user === null) return "Not logged in.";
  const potId = String(formData.get("potId") ?? "");
  const amountStr = String(formData.get("amount") ?? "");
  const from = String(formData.get("from") ?? "Donor");
  if (!potId || !amountStr) return "Missing fields.";
  const amount = Math.round(parseFloat(amountStr) * 100);
  if (!Number.isSafeInteger(amount) || amount <= 0) return "Invalid amount.";
  try {
    await treasury.deposit({ actorId: user.uid, potId, amountMinor: amount, from, category: "donation" });
    revalidatePath("/");
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : "Error.";
  }
}

export async function approveRequest(requestId: string): Promise<{ ok: boolean; message: string }> {
  const user = await currentUser();
  if (user === null) return { ok: false, message: "Not logged in." };
  try {
    await treasury.approve(requestId, user.uid);
    revalidatePath("/");
    return { ok: true, message: "Approved." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Error." };
  }
}

export async function rejectRequest(requestId: string): Promise<{ ok: boolean; message: string }> {
  const user = await currentUser();
  if (user === null) return { ok: false, message: "Not logged in." };
  try {
    await treasury.reject(requestId, user.uid);
    revalidatePath("/");
    return { ok: true, message: "Rejected." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Error." };
  }
}

export async function executeRequest(requestId: string): Promise<{ ok: boolean; message: string }> {
  const user = await currentUser();
  if (user === null) return { ok: false, message: "Not logged in." };
  try {
    await treasury.execute(requestId, user.uid);
    revalidatePath("/");
    return { ok: true, message: "Executed." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Error." };
  }
}

/** Public donate endpoint — no login required. */
export async function publicDonate(prevState: string | null, formData: FormData): Promise<string | null> {
  // We act as a "system" member; a real app would have a donor user.
  // For the demo, we look up the first MEMBER user (team member) as the recorder.
  const users = await repo.listUsers();
  const recorder = users.find((u) => u.role === "MEMBER") ?? users[0];
  if (recorder === undefined) return "Database not initialized.";
  const potId = String(formData.get("potId") ?? "");
  const amountStr = String(formData.get("amount") ?? "");
  const from = String(formData.get("from") || "Anonymous");
  if (!potId || !amountStr) return "Missing fields.";
  const amount = Math.round(parseFloat(amountStr) * 100);
  if (!Number.isSafeInteger(amount) || amount <= 0) return "Invalid amount.";
  const pots = await repo.listPots();
  if (!pots.some((p) => p.id === potId)) return "Unknown budget line.";
  try {
    await treasury.deposit({ actorId: recorder.id, potId, amountMinor: amount, from, category: "donation" });
    revalidatePath("/transparency");
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : "Error.";
  }
}
