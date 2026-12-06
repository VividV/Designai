// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const update = vi.fn();
const eq = vi.fn();
let currentProfile: Record<string, unknown> | null = null;
let userId: string | null = "user-1";

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({
      update: (values: unknown) => {
        update(values);
        return { eq: async (...args: unknown[]) => (eq(...args), { error: null }) };
      },
    }),
  }),
}));
vi.mock("@/lib/auth/session", () => ({
  requireUser: async () => {
    if (!userId) throw Object.assign(new Error("NEXT_REDIRECT"), { url: "/login" });
    return { id: userId, email: "a@b.co" };
  },
  getProfile: async () => currentProfile,
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url });
  },
}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

const { completeOnboardingAction, updateProfileAction } = await import("@/app/actions/profile");

const valid = () => {
  const fd = new FormData();
  fd.set("displayName", "Ada");
  fd.set("skillLevel", "absolute_beginner");
  fd.set("operatingSystem", "windows");
  fd.set("illustratorVersion", "unsure");
  return fd;
};
const idle = { status: "idle" as const };

beforeEach(() => {
  update.mockReset();
  eq.mockReset();
  userId = "user-1";
  currentProfile = { ai_training_consent: false, onboarded_at: null };
});

describe("profile actions", () => {
  it("completes onboarding, scoped to the signed-in user", async () => {
    await expect(completeOnboardingAction(idle, valid())).rejects.toMatchObject({
      url: "/dashboard",
    });
    expect(update.mock.calls[0][0]).toMatchObject({
      display_name: "Ada",
      onboarded_at: expect.any(String),
    });
    expect(eq).toHaveBeenCalledWith("id", "user-1");
  });

  it("does not reset onboarded_at for already onboarded users", async () => {
    currentProfile = { ai_training_consent: false, onboarded_at: "2026-01-01T00:00:00Z" };
    await updateProfileAction(idle, valid());
    expect(update.mock.calls[0][0]).not.toHaveProperty("onboarded_at");
  });

  it("timestamps consent changes only when consent changes", async () => {
    const fd = valid();
    fd.set("aiTrainingConsent", "on");
    await updateProfileAction(idle, fd);
    expect(update.mock.calls[0][0]).toMatchObject({
      ai_training_consent: true,
      consent_updated_at: expect.any(String),
    });
    update.mockReset();
    await updateProfileAction(idle, valid());
    expect(update.mock.calls[0][0]).not.toHaveProperty("consent_updated_at");
  });

  it("returns validation errors without writing", async () => {
    const fd = valid();
    fd.delete("operatingSystem");
    const res = await updateProfileAction(idle, fd);
    expect(res.fieldErrors?.operatingSystem).toBeDefined();
    expect(update).not.toHaveBeenCalled();
  });

  it("requires a signed-in user", async () => {
    userId = null;
    await expect(updateProfileAction(idle, valid())).rejects.toMatchObject({ url: "/login" });
    expect(update).not.toHaveBeenCalled();
  });
});
