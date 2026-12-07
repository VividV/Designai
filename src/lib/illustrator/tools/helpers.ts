import type { IllustratorTool } from "../schema";

type Shortcut = IllustratorTool["shortcut"];
type Keys = [string, ...string[]];

/** Same key(s) on both platforms, e.g. same("P"). */
export const same = (...k: Keys): Shortcut => ({ windows: k, mac: k });
/** Ctrl (Windows) / Cmd (Mac) + keys. */
export const mod = (...k: Keys): Shortcut => ({ windows: ["Ctrl", ...k], mac: ["Cmd", ...k] });
/** Shift + Ctrl/Cmd + keys. */
export const shiftMod = (...k: Keys): Shortcut => ({
  windows: ["Shift", "Ctrl", ...k],
  mac: ["Shift", "Cmd", ...k],
});
/** Alt/Option + Ctrl/Cmd + keys. */
export const altMod = (...k: Keys): Shortcut => ({
  windows: ["Alt", "Ctrl", ...k],
  mac: ["Option", "Cmd", ...k],
});
export const none: Shortcut = { windows: null, mac: null };

/** Key tip helpers (always both platforms). */
export const tipKeys = {
  same: (...k: Keys) => ({ windows: k, mac: k }),
  mod: (...k: string[]) => ({ windows: ["Ctrl", ...k] as Keys, mac: ["Cmd", ...k] as Keys }),
  alt: (...k: string[]) => ({ windows: ["Alt", ...k] as Keys, mac: ["Option", ...k] as Keys }),
  shift: (...k: Keys) => ({ windows: ["Shift", ...k] as Keys, mac: ["Shift", ...k] as Keys }),
  shiftMod: (...k: Keys) => ({
    windows: ["Shift", "Ctrl", ...k] as Keys,
    mac: ["Shift", "Cmd", ...k] as Keys,
  }),
  altMod: (...k: Keys) => ({
    windows: ["Alt", "Ctrl", ...k] as Keys,
    mac: ["Option", "Cmd", ...k] as Keys,
  }),
};

/** Appended to toolbar locations: the default Basic toolbar hides many tools. */
export const ADVANCED_TOOLBAR_HINT =
  "If you can’t see it, your toolbar may be the shorter Basic version — choose Window → Toolbars → Advanced to show every tool.";

export const NESTED_HINT =
  "Press and hold the visible tool’s button (or right-click it) to see the tools hidden underneath.";

export type ToolEntry = IllustratorTool;
