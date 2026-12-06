import { describe, expect, it } from "vitest";

import { friendlyAuthError } from "@/lib/auth/errors";
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  toFieldErrors,
} from "@/lib/validation/auth";
import { profileFormToInput, profileSchema } from "@/lib/validation/profile";

describe("auth validation", () => {
  it("normalises email addresses", () => {
    const r = loginSchema.parse({ email: "  Ada@Example.COM ", password: "x" });
    expect(r.email).toBe("ada@example.com");
  });

  it("explains password rules in plain language", () => {
    const r = registerSchema.safeParse({ displayName: "Ada", email: "a@b.co", password: "short" });
    expect(r.success).toBe(false);
    if (!r.success) expect(toFieldErrors(r.error).password).toMatch(/at least 8 characters/);
    const noDigit = registerSchema.safeParse({
      displayName: "Ada",
      email: "a@b.co",
      password: "abcdefgh",
    });
    if (!noDigit.success) expect(toFieldErrors(noDigit.error).password).toMatch(/number/);
  });

  it("requires a name and a valid email to register", () => {
    const r = registerSchema.safeParse({ displayName: " ", email: "nope", password: "abcd1234" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const errors = toFieldErrors(r.error);
      expect(errors.displayName).toBeDefined();
      expect(errors.email).toMatch(/valid email/);
    }
  });

  it("requires matching passwords on reset", () => {
    const r = resetPasswordSchema.safeParse({ password: "abcd1234", confirmPassword: "abcd1235" });
    expect(r.success).toBe(false);
    if (!r.success) expect(toFieldErrors(r.error).confirmPassword).toMatch(/don’t match/);
  });
});

describe("friendlyAuthError", () => {
  it("does not reveal whether an account exists", () => {
    const msg = friendlyAuthError({ code: "invalid_credentials" });
    expect(msg).toMatch(/don’t match/);
    expect(msg).not.toMatch(/no account|not found|not registered/i);
  });

  it("handles rate limiting", () => {
    expect(friendlyAuthError({ status: 429 })).toMatch(/Too many attempts/);
  });

  it("falls back to a generic message without leaking internals", () => {
    expect(friendlyAuthError({ message: "relation auth.users does not exist" })).toBe(
      "Something went wrong. Please try again.",
    );
  });
});

describe("profile validation", () => {
  const base = () => {
    const fd = new FormData();
    fd.set("displayName", "Ada");
    fd.set("skillLevel", "beginner");
    fd.set("operatingSystem", "macos");
    fd.set("illustratorVersion", "2025");
    return fd;
  };

  it("parses a complete onboarding form", () => {
    const fd = base();
    fd.append("learningGoals", "logos");
    fd.append("learningGoals", "patterns");
    const r = profileSchema.parse(profileFormToInput(fd));
    expect(r).toMatchObject({ learningGoals: ["logos", "patterns"], aiTrainingConsent: false });
  });

  it("only records AI training consent when explicitly ticked", () => {
    const fd = base();
    expect(profileSchema.parse(profileFormToInput(fd)).aiTrainingConsent).toBe(false);
    fd.set("aiTrainingConsent", "on");
    expect(profileSchema.parse(profileFormToInput(fd)).aiTrainingConsent).toBe(true);
  });

  it("rejects unknown option values", () => {
    const fd = base();
    fd.set("operatingSystem", "linux");
    fd.append("learningGoals", "hacking");
    const r = profileSchema.safeParse(profileFormToInput(fd));
    expect(r.success).toBe(false);
    if (!r.success) {
      const errors = toFieldErrors(r.error);
      expect(errors.operatingSystem).toBeDefined();
      expect(Object.keys(errors).some((k) => k.startsWith("learningGoals"))).toBe(true);
    }
  });
});
