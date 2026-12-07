import { mod, none, same, tipKeys, type ToolEntry } from "./helpers";

export const colourTools: ToolEntry[] = [
  {
    slug: "fill-and-stroke",
    name: "Fill and Stroke",
    kind: "panel",
    category: "colour",
    difficulty: "beginner",
    aliases: [
      "fill and stroke",
      "fill",
      "fill colour",
      "fill color",
      "stroke colour",
      "stroke color",
      "colour panel",
      "color panel",
    ],
    icon: "SquareDot",
    shortcut: same("X"),
    keyTips: [
      { keys: tipKeys.shift("X"), description: "Swap the fill and stroke colours." },
      { keys: tipKeys.same("D"), description: "Reset to the default white fill and black stroke." },
      { keys: tipKeys.same("/"), description: "Set the active fill or stroke to None." },
      { keys: tipKeys.same("F6"), description: "Open the Color panel." },
    ],
    location: {
      description:
        "The two overlapping squares near the bottom of the toolbar, and the Appearance section of the Properties panel.",
      menu: ["Window", "Color"],
    },
    purpose: "Set the inside colour (fill) and outline colour (stroke) of objects.",
    explanation:
      "Every shape has a fill (the colour inside) and a stroke (the colour of its outline). In the toolbar, the solid square is the fill and the square with a hole is the stroke — whichever is in front is the one you’re changing. Press X to switch which one is active. A red diagonal line means None.",
    steps: [
      "Select the object.",
      "Click the fill square in the toolbar (or press X until the fill is in front).",
      "Choose a colour from the Swatches or Color panel, or the Properties panel.",
      "Press X to switch to the stroke and choose its colour, or press / for no stroke.",
    ],
    settings: [
      {
        name: "None",
        description: "Removes the fill or stroke colour entirely (shown as a red slash).",
      },
    ],
    commonMistakes: [
      {
        mistake: "Changing the stroke colour when you meant the fill.",
        fix: "Check which square is in front in the toolbar. Press X to swap which one is active.",
      },
      {
        mistake: "A shape seems to vanish.",
        fix: "Both fill and stroke may be None. Give it a fill colour.",
      },
    ],
    tips: [],
    examples: ["Giving a circle a coral fill and no stroke."],
    related: ["swatches", "stroke", "eyedropper", "gradient"],
    versionNotes: [],
  },
  {
    slug: "swatches",
    name: "Swatches Panel",
    kind: "panel",
    category: "colour",
    difficulty: "beginner",
    aliases: ["swatches", "swatches panel", "colour swatches", "palette", "global colour"],
    icon: "Palette",
    shortcut: none,
    keyTips: [],
    location: { description: "Window menu → Swatches.", menu: ["Window", "Swatches"] },
    purpose: "Save and reuse the colours of your design.",
    explanation:
      "The Swatches panel stores named colours, gradients and patterns. Saving the colours from your reference as swatches keeps your design consistent. Global swatches (marked with a white corner) update every object that uses them when you edit the swatch.",
    steps: [
      "Open Window → Swatches.",
      "Select an object with the colour you want and click the New Swatch button (+) at the bottom of the panel.",
      "Tick Global if you want to change it everywhere later, then click OK.",
      "Click a swatch to apply it to the selected object’s fill or stroke.",
    ],
    settings: [
      { name: "Global", description: "Edits to the swatch update every object that uses it." },
    ],
    commonMistakes: [
      {
        mistake: "Editing a swatch doesn’t update the artwork.",
        fix: "Only global swatches update existing artwork. Re-create it with Global ticked.",
      },
    ],
    tips: ["Group related swatches into a colour group folder to keep them tidy."],
    examples: ["Saving the five brand colours from a reference poster."],
    related: ["fill-and-stroke", "eyedropper", "magic-wand"],
    versionNotes: [],
  },
  {
    slug: "eyedropper",
    name: "Eyedropper Tool",
    kind: "tool",
    category: "colour",
    difficulty: "beginner",
    aliases: ["eyedropper", "eyedropper tool", "colour picker", "color picker", "eye dropper"],
    icon: "Pipette",
    shortcut: same("I"),
    keyTips: [
      {
        keys: tipKeys.same("Shift"),
        description:
          "Hold Shift and click to sample only the colour, not the stroke weight and other styles.",
      },
    ],
    location: { description: "The pipette icon in the toolbar, grouped with the Measure Tool." },
    purpose: "Copy colours and styles from one object to another.",
    explanation:
      "Select the object you want to change, then click another object with the Eyedropper — the selected object takes on its fill, stroke and other appearance. You can also sample colours from a placed reference image.",
    steps: [
      "Select the object you want to recolour.",
      "Press I to choose the Eyedropper.",
      "Click the object or image area whose colour you want to copy.",
    ],
    settings: [
      {
        name: "Eyedropper Options",
        description: "Double-click the tool to choose which attributes it picks up and applies.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Nothing changes when clicking with the Eyedropper.",
        fix: "Select the object to change first, then click the source colour.",
      },
      {
        mistake: "The object also picks up an unwanted stroke or effect.",
        fix: "Hold Shift while clicking to sample colour only.",
      },
    ],
    tips: ["Sampling colours from your reference image is a fast way to build a matching palette."],
    examples: ["Matching a shape’s colour to the sky in a reference photo."],
    related: ["swatches", "fill-and-stroke"],
    versionNotes: [],
  },
  {
    slug: "gradient",
    name: "Gradient Tool and Panel",
    kind: "tool",
    category: "colour",
    difficulty: "intermediate",
    aliases: [
      "gradient",
      "gradient tool",
      "gradient panel",
      "linear gradient",
      "radial gradient",
      "freeform gradient",
    ],
    icon: "Blend",
    shortcut: same("G"),
    keyTips: [{ keys: tipKeys.mod("F9"), description: "Open the Gradient panel." }],
    location: {
      description:
        "The Gradient Tool is in the toolbar; the Gradient panel is under Window → Gradient.",
      menu: ["Window", "Gradient"],
    },
    purpose: "Fill shapes with smooth blends between two or more colours.",
    explanation:
      "A gradient fades from one colour to another. Linear gradients go in a straight line, radial gradients spread from the centre, and freeform gradients let you place colour points anywhere. Use the Gradient panel to choose colours (the small stops under the slider) and the Gradient Tool to drag the direction on the artwork.",
    steps: [
      "Select the shape and make sure the fill is active.",
      "Open Window → Gradient (Ctrl+F9 / Cmd+F9) and click the gradient swatch to apply a default gradient.",
      "Choose Linear, Radial or Freeform.",
      "Double-click each colour stop under the slider to change its colour.",
      "Press G and drag across the shape to set the gradient’s direction.",
    ],
    settings: [
      { name: "Type", description: "Linear, Radial or Freeform." },
      { name: "Angle", description: "Direction of a linear gradient." },
      {
        name: "Colour stops",
        description: "Colours along the gradient; drag to move them, drag off to remove.",
      },
    ],
    commonMistakes: [
      {
        mistake: "The gradient goes on the stroke instead of the fill.",
        fix: "Make the fill active (press X) before applying the gradient.",
      },
      {
        mistake:
          "Dragging the Gradient Tool across several separate objects only affects each one separately.",
        fix: "Select them all first, then drag one gradient across the whole selection.",
      },
    ],
    tips: [],
    examples: ["A sunset background fading from orange to purple."],
    related: ["fill-and-stroke", "swatches", "blend", "transparency"],
    versionNotes: [
      { appliesTo: { max: 2018 }, note: "Freeform gradients need Illustrator 2019 or later." },
    ],
  },
  {
    slug: "stroke",
    name: "Stroke Panel",
    kind: "panel",
    category: "colour",
    difficulty: "beginner",
    aliases: [
      "stroke",
      "stroke panel",
      "stroke weight",
      "line weight",
      "dashed line",
      "arrowheads",
    ],
    icon: "Minus",
    shortcut: mod("F10"),
    keyTips: [],
    location: {
      description:
        "Window menu → Stroke, or click the underlined word Stroke in the Properties panel.",
      menu: ["Window", "Stroke"],
    },
    purpose: "Control how thick outlines are, their ends and corners, and dashes or arrowheads.",
    explanation:
      "The Stroke panel controls the thickness (weight) of an object’s outline, how line ends look (caps), how corners join, whether the stroke sits inside, centred or outside the path, and whether it is dashed or has arrowheads.",
    steps: [
      "Select the object.",
      "Open Window → Stroke (Ctrl+F10 / Cmd+F10).",
      "Set the Weight (e.g. 2 pt).",
      "Choose Round Cap and Round Join for friendly, rounded line ends.",
    ],
    settings: [
      { name: "Weight", description: "Thickness of the stroke." },
      { name: "Cap", description: "Butt, Round or Projecting line ends." },
      { name: "Corner", description: "Miter, Round or Bevel joins at corners." },
      {
        name: "Align Stroke",
        description: "Centre, Inside or Outside the path (closed shapes only).",
      },
      { name: "Dashed Line", description: "Creates dashes and gaps along the stroke." },
    ],
    commonMistakes: [
      {
        mistake: "Only the basic weight setting is visible.",
        fix: "Click the panel menu (☰) and choose Show Options.",
      },
    ],
    tips: [],
    examples: ["Making rounded, 3 pt line icons.", "Drawing a dashed cut line on a coupon."],
    related: ["fill-and-stroke", "width", "outline-stroke", "line-segment"],
    versionNotes: [],
  },
];
