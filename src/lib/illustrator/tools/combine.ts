import {
  ADVANCED_TOOLBAR_HINT,
  mod,
  none,
  same,
  shiftMod,
  tipKeys,
  type ToolEntry,
} from "./helpers";

export const combineTools: ToolEntry[] = [
  {
    slug: "shape-builder",
    name: "Shape Builder Tool",
    kind: "tool",
    category: "combine",
    difficulty: "beginner",
    aliases: ["shape builder", "shape builder tool", "merge shapes"],
    icon: "Combine",
    shortcut: { windows: ["Shift", "M"], mac: ["Shift", "M"] },
    keyTips: [
      {
        keys: tipKeys.alt(),
        description: "Hold Alt (Option on Mac) and click or drag over areas to delete them.",
      },
    ],
    location: {
      description:
        "In the toolbar, shown as a cursor over two overlapping circles with a plus sign.",
    },
    purpose: "Merge or delete overlapping parts of shapes by dragging over them.",
    explanation:
      "Select overlapping shapes, then drag across the areas you want to join into one shape. Hold Alt (Option on Mac) and click an area to remove it. Shape Builder is the most intuitive way to build icons and logos from simple circles and rectangles.",
    steps: [
      "Draw overlapping shapes and select them all with the Selection Tool.",
      "Press Shift+M to choose the Shape Builder.",
      "Hover to see the highlighted region, then drag through the areas you want to merge.",
      "Alt-click (Option-click) any area you want to delete.",
    ],
    settings: [
      { name: "Gap Detection", description: "Treats small gaps between shapes as closed areas." },
      { name: "Pick Colour From", description: "Which colour the merged shape gets." },
    ],
    commonMistakes: [
      {
        mistake: "Nothing gets highlighted.",
        fix: "Select all the overlapping shapes first — Shape Builder only works on a selection.",
      },
      {
        mistake: "The merged shape takes an unexpected colour.",
        fix: "Start dragging from inside the area whose colour you want to keep.",
      },
    ],
    tips: [],
    examples: [
      "Building a cloud from three overlapping circles and a rectangle.",
      "Cutting a crescent moon from two circles.",
    ],
    related: ["pathfinder", "ellipse", "rectangle", "live-paint-bucket"],
    since: 2012,
    versionNotes: [],
  },
  {
    slug: "pathfinder",
    name: "Pathfinder Panel",
    kind: "panel",
    category: "combine",
    difficulty: "beginner",
    aliases: [
      "pathfinder",
      "pathfinder panel",
      "unite",
      "minus front",
      "intersect",
      "exclude",
      "divide",
      "pathfinder unite",
    ],
    icon: "SquaresUnite",
    shortcut: shiftMod("F9"),
    keyTips: [],
    location: {
      description:
        "Window menu → Pathfinder. Quick buttons also appear in the Properties panel when two or more shapes are selected.",
      menu: ["Window", "Pathfinder"],
    },
    purpose: "Combine, subtract or split overlapping shapes with one click.",
    explanation:
      "The Pathfinder panel has buttons that combine selected shapes in different ways. Unite merges them into one. Minus Front cuts the top shape out of the one below. Intersect keeps only the overlap. Exclude removes the overlap. Divide splits everything into separate pieces along every edge.",
    steps: [
      "Select two or more overlapping shapes.",
      "Open Window → Pathfinder (Shift+Ctrl+F9 / Shift+Cmd+F9).",
      "Click a Shape Mode button: Unite, Minus Front, Intersect or Exclude.",
      "If you used Divide, ungroup the result (Shift+Ctrl+G / Shift+Cmd+G) to move the pieces.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Minus Front removes the wrong shape.",
        fix: "Minus Front always cuts with the top shape. Bring the cutting shape to the front first (Shift+Ctrl+] / Shift+Cmd+]).",
      },
      {
        mistake: "Buttons are greyed out.",
        fix: "Select at least two shapes. Pathfinder doesn’t work on a single shape.",
      },
    ],
    tips: [
      "Alt/Option-click a Shape Mode button to keep the result as a live, editable compound shape.",
    ],
    examples: [
      "Punching a hole in a shape with Minus Front.",
      "Merging letters into a single logo shape with Unite.",
    ],
    related: ["shape-builder", "group", "clipping-mask", "arrange"],
    versionNotes: [],
  },
  {
    slug: "live-paint-bucket",
    name: "Live Paint Bucket",
    kind: "tool",
    category: "combine",
    difficulty: "intermediate",
    aliases: ["live paint", "live paint bucket", "paint bucket", "fill bucket"],
    icon: "PaintBucket",
    shortcut: same("K"),
    keyTips: [
      {
        keys: tipKeys.same("←"),
        description: "Use the arrow keys to cycle through swatches while the tool is active.",
      },
    ],
    location: {
      description: `In the toolbar, grouped with the Shape Builder. ${ADVANCED_TOOLBAR_HINT}`,
    },
    purpose: "Fill the enclosed areas between lines with colour, like a colouring book.",
    explanation:
      "Select line art and click it with the Live Paint Bucket to make a Live Paint group. Then each area enclosed by the lines can be filled with a different colour — even if the shapes aren’t closed or separate — just by clicking.",
    steps: [
      "Select your line drawing.",
      "Press K and click the artwork to create a Live Paint group.",
      "Pick a colour and click inside any enclosed area to fill it.",
    ],
    settings: [
      {
        name: "Gap Options",
        description: "Lets the bucket fill areas that have small gaps in their outlines.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Colour leaks into neighbouring areas.",
        fix: "There’s a gap in the line art. Close it, or turn on Gap Detection in Object → Live Paint → Gap Options.",
      },
    ],
    tips: ["Object → Live Paint → Expand turns the result into normal shapes."],
    examples: ["Colouring a hand-drawn character outline."],
    related: ["shape-builder", "swatches", "pencil"],
    versionNotes: [],
  },
  {
    slug: "clipping-mask",
    name: "Clipping Mask",
    kind: "command",
    category: "combine",
    difficulty: "intermediate",
    aliases: ["clipping mask", "clip mask", "mask", "make clipping mask", "make mask"],
    icon: "Crop",
    shortcut: mod("7"),
    keyTips: [{ keys: tipKeys.altMod("7"), description: "Release the clipping mask." }],
    location: {
      description: "Object menu → Clipping Mask → Make.",
      menu: ["Object", "Clipping Mask", "Make"],
    },
    purpose: "Show artwork only inside a shape, hiding everything outside it.",
    explanation:
      "A clipping mask uses the top shape as a window: only the artwork underneath that falls inside the shape stays visible. Nothing is deleted, so you can move the artwork inside the mask or release it later.",
    steps: [
      "Place the shape you want to use as the window on top of the artwork.",
      "Select both the shape and the artwork.",
      "Press Ctrl+7 (Cmd+7 on Mac), or choose Object → Clipping Mask → Make.",
      "Double-click the result to adjust the artwork inside.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "The wrong object becomes the mask.",
        fix: "The topmost selected object is always the mask. Bring your mask shape to the front first.",
      },
      {
        mistake: "The mask shape loses its colour.",
        fix: "This is normal — the mask becomes invisible. Add a copy behind for a background colour.",
      },
    ],
    tips: [],
    examples: [
      "Placing a pattern inside a circle badge.",
      "Cropping a photo into a rounded rectangle.",
    ],
    related: ["pathfinder", "arrange", "layers", "pattern"],
    versionNotes: [],
  },
  {
    slug: "offset-path",
    name: "Offset Path",
    kind: "command",
    category: "combine",
    difficulty: "intermediate",
    aliases: ["offset path", "offset", "outline offset"],
    icon: "SquareDashed",
    shortcut: none,
    keyTips: [],
    location: {
      description: "Object menu → Path → Offset Path.",
      menu: ["Object", "Path", "Offset Path"],
    },
    purpose: "Make a larger or smaller copy of a shape’s outline at an even distance.",
    explanation:
      "Offset Path creates a new shape a fixed distance outside (positive number) or inside (negative number) of the selected shape. It’s ideal for outlines around stickers and lettering, because the gap stays even all the way round — unlike scaling.",
    steps: [
      "Select the shape or outlined text.",
      "Choose Object → Path → Offset Path.",
      "Type an Offset (e.g. 6 px), tick Preview and choose Round joins for a soft outline.",
      "Click OK and colour the new shape, which sits behind the original.",
    ],
    settings: [
      {
        name: "Offset",
        description: "Distance from the original edge; negative values shrink inwards.",
      },
      { name: "Joins", description: "Miter (sharp), Round or Bevel corners." },
    ],
    commonMistakes: [
      {
        mistake: "Scaling a shape to make an outline gives uneven thickness.",
        fix: "Use Offset Path instead for an even border.",
      },
    ],
    tips: ["Unite the offset pieces with Pathfinder for a single sticker outline."],
    examples: ["Adding a white sticker border around a lettering design."],
    related: ["outline-stroke", "pathfinder", "create-outlines"],
    versionNotes: [],
  },
  {
    slug: "outline-stroke",
    name: "Outline Stroke",
    kind: "command",
    category: "combine",
    difficulty: "intermediate",
    aliases: ["outline stroke", "expand stroke", "stroke to fill"],
    icon: "SquareSquare",
    shortcut: none,
    keyTips: [],
    location: {
      description: "Object menu → Path → Outline Stroke.",
      menu: ["Object", "Path", "Outline Stroke"],
    },
    purpose: "Turn a stroke into a filled shape you can edit and combine.",
    explanation:
      "Strokes are lines with a thickness setting. Outline Stroke converts that line into a solid filled shape of the same size, so it no longer changes thickness when scaled and it can be combined with Pathfinder or Shape Builder.",
    steps: [
      "Select the stroked path.",
      "Choose Object → Path → Outline Stroke.",
      "The stroke becomes a filled shape with the same colour.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Outlining strokes too early and losing the easy thickness control.",
        fix: "Keep a copy of the original path, or outline as one of the final steps.",
      },
    ],
    tips: [],
    examples: ["Combining a line icon’s strokes into one shape for a logo."],
    related: ["stroke", "offset-path", "pathfinder", "width"],
    versionNotes: [],
  },
];
