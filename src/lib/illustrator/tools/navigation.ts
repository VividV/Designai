import { same, tipKeys, type ToolEntry } from "./helpers";

export const navigationTools: ToolEntry[] = [
  {
    slug: "hand",
    name: "Hand Tool",
    kind: "tool",
    category: "navigation",
    difficulty: "beginner",
    aliases: ["hand", "hand tool", "pan"],
    icon: "Hand",
    shortcut: same("H"),
    keyTips: [
      {
        keys: tipKeys.same("Space"),
        description: "Hold Space to use the Hand Tool temporarily from any other tool.",
      },
    ],
    location: {
      description:
        "The hand icon near the bottom of the toolbar, grouped with the Rotate View Tool.",
    },
    purpose: "Move your view around the canvas without moving any artwork.",
    explanation:
      "When you’re zoomed in, the Hand Tool lets you slide the view around. Holding Space gives you the Hand Tool temporarily — let go to return to the tool you were using. This is one of the most useful habits to learn early.",
    steps: [
      "Hold the Space bar (or press H).",
      "Drag on the canvas to move the view.",
      "Let go of Space to return to your previous tool.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Pressing Space while typing adds spaces instead of panning.",
        fix: "Press Esc to leave the text first, or switch to the Hand Tool with H.",
      },
    ],
    tips: ["Double-click the Hand Tool to fit the artboard in the window."],
    examples: ["Moving around a zoomed-in detail while drawing with the Pen Tool."],
    related: ["zoom", "artboard"],
    versionNotes: [],
  },
  {
    slug: "zoom",
    name: "Zoom Tool",
    kind: "tool",
    category: "navigation",
    difficulty: "beginner",
    aliases: ["zoom", "zoom tool", "zoom in", "zoom out", "magnify"],
    icon: "ZoomIn",
    shortcut: same("Z"),
    keyTips: [
      { keys: tipKeys.mod("+"), description: "Zoom in." },
      { keys: tipKeys.mod("-"), description: "Zoom out." },
      { keys: tipKeys.mod("0"), description: "Fit the artboard in the window." },
      { keys: tipKeys.mod("1"), description: "View at 100% (actual size)." },
    ],
    location: { description: "The magnifying glass near the bottom of the toolbar." },
    purpose: "Get closer to your artwork for detail, or step back to see the whole design.",
    explanation:
      "Zooming changes only your view, not the size of the artwork. Zoom in for precise work like placing anchor points; zoom out often to check how the whole design looks. Keyboard shortcuts are the fastest way to zoom.",
    steps: [
      "Press Ctrl and + (Cmd and + on Mac) to zoom in.",
      "Press Ctrl and - (Cmd and - on Mac) to zoom out.",
      "Press Ctrl+0 (Cmd+0) to fit the whole artboard on screen.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Resizing artwork when you only wanted to see it bigger.",
        fix: "Undo, then use zoom instead — it never changes the artwork’s real size.",
      },
    ],
    tips: ["With the Zoom Tool, drag left or right to zoom smoothly (animated zoom)."],
    examples: ["Zooming in to line up two anchor points exactly."],
    related: ["hand", "artboard"],
    versionNotes: [],
  },
];
