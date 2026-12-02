import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../src/auth/password";
import { createSession, parseSession, serializeSession } from "../src/auth/session";
import { roleAtLeast } from "../src/auth/roles";

describe("passwords", () => {
  it("hashes and verifies", () => {
    const hash = hashPassword("booo!");
    expect(hash).not.toContain("booo!");
    expect(verifyPassword("booo!", hash)).toBe(true);
    expect(verifyPassword("wrong", hash)).toBe(false);
  });

  it("produces unique salts", () => {
    expect(hashPassword("same")).not.toBe(hashPassword("same"));
  });
});

describe("sessions", () => {
  it("round-trips a session cookie", () => {
    const session = createSession({ id: "u1", role: "OWNER", name: "Morticia" });
    const cookie = serializeSession(session);
    const parsed = parseSession(cookie);
    expect(parsed?.uid).toBe("u1");
    expect(parsed?.role).toBe("OWNER");
    expect(parsed?.name).toBe("Morticia");
  });

  it("rejects tampered cookies", () => {
    const cookie = serializeSession(createSession({ id: "u1", role: "VIEWER", name: "x" }));
    const tampered = `${cookie.slice(0, -2)}zz`;
    expect(parseSession(tampered)).toBeNull();
  });

  it("rejects garbage and undefined", () => {
    expect(parseSession(undefined)).toBeNull();
    expect(parseSession("garbage")).toBeNull();
  });

  it("expires sessions", () => {
    const session = createSession({ id: "u1", role: "MEMBER", name: "x" });
    const expired = { ...session, exp: Math.floor(Date.now() / 1000) - 10 };
    expect(parseSession(serializeSession(expired))).toBeNull();
  });
});

describe("roles", () => {
  it("orders roles", () => {
    expect(roleAtLeast("OWNER", "MEMBER")).toBe(true);
    expect(roleAtLeast("MEMBER", "MEMBER")).toBe(true);
    expect(roleAtLeast("VIEWER", "MEMBER")).toBe(false);
  });
});
