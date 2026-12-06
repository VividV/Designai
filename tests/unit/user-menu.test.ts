import { describe, expect, it } from "vitest";

import { initials } from "@/components/app/user-menu";

describe("initials", () => {
  it.each([
    ["Ada Lovelace", null, "AL"],
    ["ada", null, "A"],
    [null, "zed@example.com", "Z"],
    ["  ", null, "?"],
  ])("%s / %s → %s", (name, email, expected) => {
    expect(initials(name, email)).toBe(expected);
  });
});
