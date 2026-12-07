import { NESTED_HINT, none, same, shiftMod, tipKeys, type ToolEntry } from "./helpers";

export const typeTools: ToolEntry[] = [
  {
    slug: "type",
    name: "Type Tool",
    kind: "tool",
    category: "type",
    difficulty: "beginner",
    aliases: ["type", "type tool", "text tool", "text", "t tool"],
    icon: "Type",
    shortcut: same("T"),
    keyTips: [
      {
        keys: tipKeys.same("Esc"),
        description: "Press Esc to stop typing and select the whole text object.",
      },
      { keys: tipKeys.mod("T"), description: "Show or hide the Character panel." },
    ],
    location: {
      description: "The capital T in the toolbar. Other type tools are hidden underneath it.",
    },
    purpose: "Add and edit text.",
    explanation:
      "Click once on the artboard to create point type — a single line that grows as you type, best for headings. Drag a box to create area type, where text wraps inside the box, best for paragraphs. Change the font, size and spacing in the Properties or Character panel.",
    steps: [
      "Press T to choose the Type Tool.",
      "Click once for a heading, or drag a box for a paragraph.",
      "Type your text. Placeholder text may appear first — just start typing to replace it.",
      "Press Esc to finish, then change the font and size in the Properties panel.",
    ],
    settings: [
      { name: "Font family & style", description: "The typeface and weight, e.g. Inter Bold." },
      { name: "Font size", description: "Text size in points." },
      { name: "Leading", description: "Space between lines." },
      { name: "Tracking", description: "Space between all letters." },
    ],
    commonMistakes: [
      {
        mistake: "Clicking on an existing shape turns it into a text box.",
        fix: "Undo, then click on an empty part of the artboard, or lock the shape first.",
      },
      {
        mistake: "Text disappears and a small red plus appears on the box.",
        fix: "The text box is too small (overset text). Make the box bigger or the text smaller.",
      },
      {
        mistake: "Stretching text with the Selection Tool and distorting the letters.",
        fix: "Change the font size instead, or hold Shift while scaling.",
      },
    ],
    tips: [
      "Turn off placeholder text in Preferences → Type → ‘Fill New Type Objects With Placeholder Text’.",
    ],
    examples: ["Adding the headline on an event poster.", "Writing a short paragraph on a flyer."],
    related: ["type-on-a-path", "create-outlines", "align"],
    versionNotes: [
      {
        appliesTo: { min: 2021 },
        note: "Recent versions can show font previews and suggest similar fonts in the font menu.",
      },
    ],
  },
  {
    slug: "type-on-a-path",
    name: "Type on a Path Tool",
    kind: "tool",
    category: "type",
    difficulty: "intermediate",
    aliases: ["type on a path", "type on path", "text on path", "path type"],
    icon: "Waves",
    shortcut: none,
    keyTips: [],
    location: { description: `Hidden under the Type Tool. ${NESTED_HINT}`, nestedUnder: "type" },
    purpose: "Make text follow a curve or the outline of a shape.",
    explanation:
      "Draw a path first — a curve or a circle — then click on it with the Type on a Path Tool. The text flows along the path. Drag the small bracket lines at the start, middle and end to slide the text or flip it to the other side.",
    steps: [
      "Draw the path you want the text to follow (e.g. an arc with the Curvature Tool or a circle).",
      "Choose Type on a Path from under the Type Tool.",
      "Click on the path and type.",
      "With the Selection Tool, drag the bracket lines to position the text.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "The text appears upside-down or inside the circle.",
        fix: "Drag the middle bracket across the path to flip it, or use Type → Type on a Path → Type on a Path Options → Flip.",
      },
    ],
    tips: [
      "The path loses its stroke when you add text; add a stroke back if you need the line visible.",
    ],
    examples: ["Curving a badge title around the top of a circle."],
    related: ["type", "ellipse", "curvature"],
    versionNotes: [],
  },
  {
    slug: "create-outlines",
    name: "Create Outlines",
    kind: "command",
    category: "type",
    difficulty: "intermediate",
    aliases: ["create outlines", "outline text", "convert text to shapes", "outline type"],
    icon: "TextCursor",
    shortcut: shiftMod("O"),
    keyTips: [],
    location: {
      description: "Type menu → Create Outlines, with the text selected.",
      menu: ["Type", "Create Outlines"],
    },
    purpose: "Turn live text into editable vector shapes.",
    explanation:
      "Create Outlines converts each letter into a normal vector shape. This lets you reshape letters with the Direct Selection Tool, and makes sure the design looks right on computers without your font. The text can no longer be edited as words afterwards, so keep a copy.",
    steps: [
      "Select the text object with the Selection Tool.",
      "Press Shift+Ctrl+O (Shift+Cmd+O on Mac), or choose Type → Create Outlines.",
      "The letters become a group of shapes you can edit.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Outlining text and then spotting a typo.",
        fix: "Before outlining, duplicate the text and hide the copy in the Layers panel as a backup.",
      },
    ],
    tips: [],
    examples: ["Customising a letter in a logo wordmark."],
    related: ["type", "direct-selection", "outline-stroke"],
    versionNotes: [],
  },
];
