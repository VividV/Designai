// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = {
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  getClaims: vi.fn(),
  signOut: vi.fn(),
};
let configured = true;

vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth }) }));
vi.mock("@/lib/supabase/config", () => ({ isSupabaseConfigured: () => configured }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url });
  },
}));

const {
  signInAction,
  signUpAction,
  requestPasswordResetAction,
  updatePasswordAction,
  signOutAction,
} = await import("@/app/actions/auth");

const idle = { status: "idle" as const };
const form = (entries: Record<string, string>) => {
  const fd = new FormData();
  Object.entries(entries).forEach(([k, v]) => fd.set(k, v));
  return fd;
};
async function redirectOf(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    return (e as { url?: string }).url;
  }
  throw new Error("expected a redirect");
}

beforeEach(() => {
  configured = true;
  Object.values(auth).forEach((fn) => fn.mockReset());
});

describe("signInAction", () => {
  it("returns field errors without calling Supabase for invalid input", async () => {
    const res = await signInAction(idle, form({ email: "bad", password: "" }));
    expect(res.status).toBe("error");
    expect(res.fieldErrors?.email).toBeDefined();
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("redirects to a safe next path after signing in", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    const url = await redirectOf(
      signInAction(idle, form({ email: "a@b.co", password: "pw", next: "/settings" })),
    );
    expect(url).toBe("/settings");
  });

  it("ignores an off-site next parameter", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    const url = await redirectOf(
      signInAction(idle, form({ email: "a@b.co", password: "pw", next: "//evil.com" })),
    );
    expect(url).toBe("/dashboard");
  });

  it("shows a friendly error and keeps the email, never the password", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { code: "invalid_credentials" } });
    const res = await signInAction(idle, form({ email: "a@b.co", password: "secret" }));
    expect(res.message).toMatch(/don’t match/);
    expect(res.values).toEqual({ email: "a@b.co" });
    expect(JSON.stringify(res)).not.toContain("secret");
  });

  it("explains when authentication is not configured", async () => {
    configured = false;
    const res = await signInAction(idle, form({ email: "a@b.co", password: "pw" }));
    expect(res.message).toMatch(/isn’t available yet/);
  });
});

describe("signUpAction", () => {
  const valid = { displayName: "Ada", email: "ada@example.com", password: "abcd1234" };

  it("asks the user to confirm their email", async () => {
    auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    const res = await signUpAction(idle, form(valid));
    expect(res.status).toBe("success");
    expect(auth.signUp.mock.calls[0][0].options.data).toEqual({ display_name: "Ada" });
    expect(auth.signUp.mock.calls[0][0].options.emailRedirectTo).toContain(
      "/auth/confirm?next=%2Fonboarding",
    );
  });

  it("gives the same response for an already registered email (no enumeration)", async () => {
    auth.signUp.mockResolvedValue({ data: {}, error: { code: "user_already_exists" } });
    const res = await signUpAction(idle, form(valid));
    expect(res.status).toBe("success");
  });

  it("goes straight to onboarding when confirmation is disabled", async () => {
    auth.signUp.mockResolvedValue({ data: { session: { access_token: "t" } }, error: null });
    expect(await redirectOf(signUpAction(idle, form(valid)))).toBe("/onboarding");
  });
});

describe("password reset", () => {
  it("responds identically whether or not the account exists", async () => {
    auth.resetPasswordForEmail.mockResolvedValue({
      error: { code: "user_not_found", status: 400 },
    });
    const a = await requestPasswordResetAction(idle, form({ email: "x@y.co" }));
    auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    const b = await requestPasswordResetAction(idle, form({ email: "x@y.co" }));
    expect(a).toEqual(b);
    expect(a.status).toBe("success");
  });

  it("requires a recovery session to set a new password", async () => {
    auth.getClaims.mockResolvedValue({ data: null });
    const res = await updatePasswordAction(
      idle,
      form({ password: "abcd1234", confirmPassword: "abcd1234" }),
    );
    expect(res.message).toMatch(/expired/);
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("updates the password and redirects", async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
    auth.updateUser.mockResolvedValue({ error: null });
    const url = await redirectOf(
      updatePasswordAction(idle, form({ password: "abcd1234", confirmPassword: "abcd1234" })),
    );
    expect(url).toBe("/dashboard?password=updated");
  });
});

describe("signOutAction", () => {
  it("signs out and returns home", async () => {
    auth.signOut.mockResolvedValue({ error: null });
    expect(await redirectOf(signOutAction())).toBe("/");
    expect(auth.signOut).toHaveBeenCalled();
  });
});
