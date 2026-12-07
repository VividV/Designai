import {
  ADVANCED_TOOLBAR_HINT,
  NESTED_HINT,
  mod,
  none,
  same,
  tipKeys,
  type ToolEntry,
} from "./helpers";

export const transformTools: ToolEntry[] = [
  {
    slug: "rotate",
    name: "Rotate Tool",
    kind: "tool",
    category: "transform",
    difficulty: "beginner",
    aliases: ["rotate", "rotate tool", "rotation"],
    icon: "RotateCw",
    shortcut: same("R"),
    keyTips: [
      {
        keys: tipKeys.alt(),
        description:
          "Alt-click (Option-click on Mac) to set the centre point and type an exact angle.",
      },
      {
        keys: tipKeys.same("Shift"),
        description: "Hold Shift while dragging to rotate in 45° steps.",
      },
    ],
    location: { description: "The circular arrow in the toolbar, grouped with the Reflect Tool." },
    purpose: "Turn objects around a centre point.",
    explanation:
      "Select an object, choose the Rotate Tool and drag to spin it around its centre. You can move the centre point (the small target icon) by clicking somewhere else first — perfect for arranging petals around a flower. Alt/Option-click to set the centre and type an exact angle, then click Copy to rotate a duplicate.",
    steps: [
      "Select the object with the Selection Tool (V).",
      "Press R to choose the Rotate Tool.",
      "To rotate around a different point, Alt-click (Option-click) there; otherwise press Enter to open the dialog.",
      "Type the angle, tick Preview, then click OK — or click Copy to rotate a duplicate.",
    ],
    settings: [
      { name: "Angle", description: "Degrees to rotate. Positive numbers turn anticlockwise." },
      { name: "Copy", description: "Rotates a duplicate and leaves the original in place." },
    ],
    commonMistakes: [
      {
        mistake: "The object rotates around the wrong point.",
        fix: "Alt-click (Option-click) exactly where you want the centre before entering the angle.",
      },
      {
        mistake: "Nothing happens when dragging.",
        fix: "Make sure the object is selected first with the Selection Tool.",
      },
    ],
    tips: ["After a rotated copy, press Ctrl+D (Cmd+D) to repeat it until the circle is full."],
    examples: [
      "Creating 8 evenly spaced petals: rotate a copy by 45°, then repeat with Transform Again.",
    ],
    related: ["transform-again", "reflect", "scale", "repeat"],
    versionNotes: [],
  },
  {
    slug: "reflect",
    name: "Reflect Tool",
    kind: "tool",
    category: "transform",
    difficulty: "beginner",
    aliases: ["reflect", "reflect tool", "mirror", "flip", "flip horizontal", "flip vertical"],
    icon: "FlipHorizontal2",
    shortcut: same("O"),
    keyTips: [
      {
        keys: tipKeys.alt(),
        description: "Alt-click (Option-click on Mac) to set the mirror line and open the dialog.",
      },
    ],
    location: {
      description: `Hidden under the Rotate Tool. ${NESTED_HINT}`,
      nestedUnder: "rotate",
    },
    purpose: "Flip objects to make mirror images.",
    explanation:
      "Reflect flips an object across an invisible line — horizontally (left-right) or vertically (up-down). Clicking Copy makes a mirrored duplicate, which is the easiest way to draw symmetrical things: draw one half, reflect a copy, and join them.",
    steps: [
      "Select the object.",
      "Press O to choose the Reflect Tool, then press Enter to open the dialog.",
      "Choose Vertical to flip left-right, or Horizontal to flip up-down.",
      "Click Copy to keep the original and create a mirrored copy.",
    ],
    settings: [
      {
        name: "Axis",
        description: "Vertical flips left-to-right; Horizontal flips top-to-bottom.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Choosing Horizontal when you wanted a left-right flip.",
        fix: "The axis is the mirror line: a vertical axis gives a left-right flip.",
      },
    ],
    tips: ["The Properties panel also has quick Flip Horizontal / Flip Vertical buttons."],
    examples: ["Drawing one wing of a butterfly and reflecting a copy for the other wing."],
    related: ["rotate", "shape-builder", "transform-again"],
    versionNotes: [],
  },
  {
    slug: "scale",
    name: "Scale Tool",
    kind: "tool",
    category: "transform",
    difficulty: "beginner",
    aliases: ["scale", "scale tool", "resize"],
    icon: "Scaling",
    shortcut: same("S"),
    keyTips: [
      {
        keys: tipKeys.same("Shift"),
        description: "Hold Shift while dragging to keep the proportions.",
      },
    ],
    location: {
      description: `In the toolbar, grouped with the Shear and Reshape tools. ${ADVANCED_TOOLBAR_HINT}`,
    },
    purpose: "Resize objects by an exact percentage.",
    explanation:
      "You can resize with the Selection Tool, but the Scale Tool gives exact control: press Enter to type a percentage, choose whether strokes and effects scale too, and make a scaled copy. Great for concentric circles or matching sizes.",
    steps: [
      "Select the object.",
      "Press S, then Enter to open the Scale dialog.",
      "Type a Uniform percentage (e.g. 80%).",
      "Tick ‘Scale Strokes & Effects’ if line thickness should change too, then click OK or Copy.",
    ],
    settings: [
      {
        name: "Uniform / Non-Uniform",
        description: "Uniform keeps proportions; Non-Uniform lets width and height differ.",
      },
      { name: "Scale Corners", description: "Scales rounded corners with the object." },
      {
        name: "Scale Strokes & Effects",
        description: "Scales stroke thickness and effects such as drop shadows.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Lines look too thick or too thin after resizing.",
        fix: "Undo and toggle ‘Scale Strokes & Effects’ before scaling again.",
      },
    ],
    tips: [],
    examples: [
      "Making a target: scale a copy of a circle to 75%, then repeat with Ctrl+D (Cmd+D on Mac).",
    ],
    related: ["selection", "free-transform", "transform-again"],
    versionNotes: [],
  },
  {
    slug: "free-transform",
    name: "Free Transform Tool",
    kind: "tool",
    category: "transform",
    difficulty: "intermediate",
    aliases: ["free transform", "free transform tool", "perspective distort", "distort"],
    icon: "Move3d",
    shortcut: same("E"),
    keyTips: [],
    location: {
      description: `In the toolbar, grouped with the Puppet Warp Tool. ${ADVANCED_TOOLBAR_HINT}`,
    },
    purpose: "Move, scale, rotate, skew or distort objects with one tool.",
    explanation:
      "Free Transform shows a small widget with options: Constrain, Free Transform, Perspective Distort and Free Distort. Free Distort lets you drag each corner on its own — handy for making flat artwork look like it’s lying on a surface.",
    steps: [
      "Select the object.",
      "Press E to choose Free Transform.",
      "Pick a mode from the small floating widget.",
      "Drag the corner handles to transform.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Text can’t be distorted with Perspective or Free Distort.",
        fix: "Create outlines from the text first (Shift+Ctrl+O / Shift+Cmd+O).",
      },
    ],
    tips: [],
    examples: ["Skewing a label so it looks like it sits on a box."],
    related: ["scale", "rotate", "selection"],
    versionNotes: [],
  },
  {
    slug: "width",
    name: "Width Tool",
    kind: "tool",
    category: "transform",
    difficulty: "intermediate",
    aliases: ["width", "width tool", "variable width stroke"],
    icon: "MoveHorizontal",
    shortcut: { windows: ["Shift", "W"], mac: ["Shift", "W"] },
    keyTips: [
      {
        keys: tipKeys.alt(),
        description:
          "Hold Alt (Option on Mac) while dragging to widen just one side of the stroke.",
      },
    ],
    location: {
      description: `In the toolbar, grouped with the Warp tools. ${ADVANCED_TOOLBAR_HINT}`,
    },
    purpose: "Make a stroke thicker in some places and thinner in others.",
    explanation:
      "Hover over any stroked path and drag outwards to make the line fatter at that spot, or inwards to thin it. This turns plain lines into hand-drawn, calligraphic-looking strokes while keeping them editable.",
    steps: [
      "Draw a path with a stroke (e.g. 4 pt).",
      "Press Shift+W to choose the Width Tool.",
      "Hover over the stroke, then drag outwards to widen that point.",
      "Drag the small diamond along the path to move the width point.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Dragging has no effect.",
        fix: "The Width Tool only works on strokes — give the path a stroke first.",
      },
    ],
    tips: ["Save a width shape as a Profile from the Stroke panel to reuse it."],
    examples: ["Tapering the ends of a leaf stem."],
    related: ["stroke", "outline-stroke", "paintbrush"],
    versionNotes: [],
  },
  {
    slug: "transform-again",
    name: "Transform Again",
    kind: "command",
    category: "transform",
    difficulty: "beginner",
    aliases: ["transform again", "repeat transform", "duplicate transform", "step and repeat"],
    icon: "Repeat",
    shortcut: mod("D"),
    keyTips: [],
    location: {
      description: "Object menu → Transform → Transform Again.",
      menu: ["Object", "Transform", "Transform Again"],
    },
    purpose: "Repeat the last move, rotate, scale or copy with one key press.",
    explanation:
      "After you move, rotate or scale something (especially with a copy), Transform Again repeats exactly the same action. It’s how designers make evenly spaced rows, circles of shapes and concentric rings quickly.",
    steps: [
      "Transform an object with a copy — for example, Alt/Option-drag it to the right, or rotate a copy by 30°.",
      "Press Ctrl+D (Cmd+D on Mac).",
      "Keep pressing until you have as many copies as you need.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Transform Again repeats the wrong action.",
        fix: "It repeats only the most recent transform. Do the copy-transform again first, then press Ctrl+D (Cmd+D) straight away.",
      },
    ],
    tips: [],
    examples: ["Making a row of evenly spaced dots.", "Completing a circle of petals."],
    related: ["rotate", "scale", "repeat", "selection"],
    versionNotes: [],
  },
  {
    slug: "repeat",
    name: "Repeat (Radial, Grid, Mirror)",
    kind: "command",
    category: "transform",
    difficulty: "intermediate",
    aliases: ["repeat", "radial repeat", "grid repeat", "mirror repeat", "object repeat"],
    icon: "Orbit",
    shortcut: none,
    keyTips: [],
    location: {
      description: "Object menu → Repeat, then choose Radial, Grid or Mirror.",
      menu: ["Object", "Repeat"],
    },
    purpose: "Create live, editable radial, grid or mirrored repeats of artwork.",
    explanation:
      "Repeat makes many linked copies of your artwork that update together. Radial arranges copies in a circle (great for flowers and mandalas), Grid tiles them in rows, and Mirror reflects them across a line. Double-click the repeat to edit the original and watch every copy update.",
    steps: [
      "Select the artwork.",
      "Choose Object → Repeat → Radial (or Grid / Mirror).",
      "Drag the on-screen handles to change the number of copies and spacing.",
      "Double-click the result to edit the source artwork.",
    ],
    settings: [
      { name: "Number of instances", description: "How many copies appear in a radial repeat." },
      { name: "Radius", description: "How far copies are from the centre." },
    ],
    commonMistakes: [
      {
        mistake: "Trying to select a single copy and getting the whole repeat.",
        fix: "Double-click to enter isolation mode, or choose Object → Expand to turn it into normal shapes.",
      },
    ],
    tips: [],
    examples: ["Building a flower from a single petal with a 12-copy radial repeat."],
    related: ["rotate", "transform-again", "reflect"],
    since: 2021,
    versionNotes: [
      {
        appliesTo: { max: 2020 },
        note: "Repeat isn’t available in Illustrator 2020 or earlier — use the Rotate Tool with Copy and Ctrl+D (Cmd+D on Mac) instead.",
      },
    ],
  },
];
