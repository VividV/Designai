import { ADVANCED_TOOLBAR_HINT, none, same, shiftMod, tipKeys, type ToolEntry } from "./helpers";

export const effectTools: ToolEntry[] = [
  {
    slug: "blend",
    name: "Blend Tool",
    kind: "tool",
    category: "effects",
    difficulty: "intermediate",
    aliases: ["blend", "blend tool", "make blend"],
    icon: "Layers2",
    shortcut: same("W"),
    keyTips: [
      { keys: tipKeys.altMod("B"), description: "Make a blend between the selected objects." },
    ],
    location: {
      description: `In the toolbar. ${ADVANCED_TOOLBAR_HINT}`,
      menu: ["Object", "Blend", "Make"],
    },
    purpose: "Create steps of shape and colour between two objects.",
    explanation:
      "A blend fills the space between two objects with in-between copies that gradually change shape and colour. With many steps it looks like a smooth 3D or gradient effect; with a few steps it makes evenly spaced repeats.",
    steps: [
      "Draw two objects (e.g. a small and a large circle in different colours).",
      "Select both and press Alt+Ctrl+B (Option+Cmd+B on Mac), or click each with the Blend Tool (W).",
      "Double-click the Blend Tool to set Spacing to Specified Steps and choose the number of steps.",
    ],
    settings: [
      { name: "Spacing", description: "Smooth Color, Specified Steps or Specified Distance." },
    ],
    commonMistakes: [
      {
        mistake: "The blend twists oddly.",
        fix: "Click matching anchor points on each object with the Blend Tool instead of using the menu.",
      },
    ],
    tips: ["Object → Blend → Replace Spine lets the blend follow any path."],
    examples: [
      "Creating a row of dots shrinking in size.",
      "Making a smooth 3D-looking tube lettering effect.",
    ],
    related: ["gradient", "transform-again"],
    versionNotes: [],
  },
  {
    slug: "drop-shadow",
    name: "Drop Shadow Effect",
    kind: "effect",
    category: "effects",
    difficulty: "beginner",
    aliases: ["drop shadow", "shadow", "drop shadow effect"],
    icon: "SquareStack",
    shortcut: none,
    keyTips: [],
    location: {
      description:
        "Effect menu → Stylize → Drop Shadow (the first Stylize, under Illustrator Effects).",
      menu: ["Effect", "Stylize", "Drop Shadow"],
    },
    purpose: "Add an adjustable, soft or hard shadow behind an object.",
    explanation:
      "Effects change how an object looks without changing its actual shape, so you can edit or remove them later in the Appearance panel. Drop Shadow adds a shadow offset behind the object; set Blur to 0 for a flat, retro-style shadow.",
    steps: [
      "Select the object.",
      "Choose Effect → Stylize → Drop Shadow.",
      "Tick Preview, then adjust Opacity, X and Y Offset and Blur.",
      "Click OK. Edit it later from Window → Appearance.",
    ],
    settings: [
      { name: "Mode / Opacity", description: "How the shadow blends and how strong it is." },
      { name: "X / Y Offset", description: "How far right and down the shadow sits." },
      { name: "Blur", description: "How soft the shadow edge is. 0 gives a hard shadow." },
    ],
    commonMistakes: [
      {
        mistake: "Applying the effect again to edit it, stacking two shadows.",
        fix: "Edit the existing effect by clicking its name in the Appearance panel.",
      },
    ],
    tips: [],
    examples: ["A hard offset shadow behind a bold headline."],
    related: ["transparency", "selection"],
    versionNotes: [],
    reviewNote:
      "Effect menu has two Stylize submenus (Illustrator Effects and Photoshop Effects); confirm wording in the current version.",
  },
  {
    slug: "transparency",
    name: "Transparency Panel",
    kind: "panel",
    category: "effects",
    difficulty: "beginner",
    aliases: ["transparency", "opacity", "transparency panel", "blending mode", "blend mode"],
    icon: "Droplet",
    shortcut: shiftMod("F10"),
    keyTips: [],
    location: {
      description: "Window menu → Transparency, or Opacity in the Properties panel.",
      menu: ["Window", "Transparency"],
    },
    purpose: "Make objects see-through and change how their colours mix with what’s below.",
    explanation:
      "Opacity controls how see-through an object is (100% is solid). Blending modes like Multiply or Screen mix the object’s colours with the colours underneath, which is useful for shadows, highlights and overlapping colour effects.",
    steps: [
      "Select the object.",
      "Open Window → Transparency (Shift+Ctrl+F10 / Shift+Cmd+F10).",
      "Lower the Opacity, or choose a blending mode such as Multiply.",
    ],
    settings: [
      { name: "Opacity", description: "0% is invisible, 100% is fully solid." },
      {
        name: "Blending mode",
        description: "How colours combine with those below, e.g. Multiply darkens.",
      },
    ],
    commonMistakes: [
      {
        mistake: "A whole group fades when only one shape should.",
        fix: "Select just that shape with the Group Selection Tool first.",
      },
    ],
    tips: [],
    examples: ["Overlapping semi-transparent circles in a modern logo."],
    related: ["gradient", "drop-shadow", "fill-and-stroke"],
    versionNotes: [],
  },
  {
    slug: "pattern",
    name: "Pattern Options (Make Pattern)",
    kind: "command",
    category: "effects",
    difficulty: "intermediate",
    aliases: ["pattern", "make pattern", "pattern options", "seamless pattern", "repeat pattern"],
    icon: "Grid3x3",
    shortcut: none,
    keyTips: [],
    location: { description: "Object menu → Pattern → Make.", menu: ["Object", "Pattern", "Make"] },
    purpose: "Turn artwork into a seamless repeating pattern swatch.",
    explanation:
      "Select some artwork and choose Object → Pattern → Make. Illustrator opens Pattern Editing Mode, showing how the tile repeats. Adjust the tile type and spacing, then click Done — the pattern is saved in the Swatches panel and can fill any shape.",
    steps: [
      "Select the artwork for one tile.",
      "Choose Object → Pattern → Make.",
      "In the Pattern Options panel, pick a Tile Type (Grid, Brick or Hex) and adjust Width and Height.",
      "Click Done at the top of the window.",
      "Select a shape and click the new pattern swatch to fill it.",
    ],
    settings: [
      { name: "Tile Type", description: "Grid, Brick by Row/Column or Hex layout." },
      {
        name: "Width / Height",
        description: "Size of the repeating tile; changes the gaps between motifs.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Getting stuck in Pattern Editing Mode.",
        fix: "Click Done (or Cancel) in the grey bar at the top of the document window.",
      },
      {
        mistake: "Scaling a shape doesn’t scale its pattern.",
        fix: "Turn on Transform Patterns in the Scale dialog or Preferences → General.",
      },
    ],
    tips: [],
    examples: ["Making a repeating floral pattern for wrapping paper."],
    related: ["swatches", "clipping-mask", "repeat"],
    since: 2013,
    versionNotes: [],
  },
  {
    slug: "image-trace",
    name: "Image Trace",
    kind: "panel",
    category: "effects",
    difficulty: "intermediate",
    aliases: ["image trace", "live trace", "trace", "vectorize", "vectorise"],
    icon: "ScanLine",
    shortcut: none,
    keyTips: [],
    location: {
      description:
        "Window menu → Image Trace, or the Image Trace button in the Properties panel when an image is selected.",
      menu: ["Window", "Image Trace"],
    },
    purpose: "Automatically convert a placed raster image into vector shapes.",
    explanation:
      "Image Trace reads the pixels of a placed photo or scan and creates vector paths from them. Presets like Black and White Logo or 6 Colors are good starting points. Tracing is quick but rarely perfect — for learning, drawing shapes yourself teaches far more, so use tracing for rough sketches and scans.",
    steps: [
      "Place the image (File → Place) and select it.",
      "Open Window → Image Trace.",
      "Choose a Preset and tick Preview.",
      "Adjust Threshold or Colors, then click Expand in the Properties panel to get editable paths.",
    ],
    settings: [
      { name: "Mode", description: "Black and White, Grayscale or Color." },
      { name: "Threshold / Colors", description: "How much detail or how many colours are kept." },
    ],
    commonMistakes: [
      {
        mistake: "The result has thousands of messy points.",
        fix: "Lower the Paths and Corners sliders, or reduce Colors.",
      },
      {
        mistake: "The traced result can’t be edited with the Direct Selection Tool.",
        fix: "Click Expand after tracing.",
      },
    ],
    tips: [],
    examples: ["Turning a hand-drawn ink sketch into vector line art."],
    related: ["pen", "live-paint-bucket"],
    versionNotes: [],
  },
];
