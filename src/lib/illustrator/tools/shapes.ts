import { ADVANCED_TOOLBAR_HINT, NESTED_HINT, none, same, tipKeys, type ToolEntry } from "./helpers";

const shapeKeyTips = [
  {
    keys: tipKeys.same("Shift"),
    description: "Hold Shift while dragging to keep the shape perfectly even (square, circle).",
  },
  {
    keys: tipKeys.alt(),
    description: "Hold Alt (Option on Mac) to draw outwards from the centre.",
  },
  {
    keys: tipKeys.same("Space"),
    description: "Hold Space while dragging to move the shape before you let go.",
  },
];

export const shapeTools: ToolEntry[] = [
  {
    slug: "rectangle",
    name: "Rectangle Tool",
    kind: "tool",
    category: "shapes",
    difficulty: "beginner",
    aliases: ["rectangle", "rectangle tool", "square tool", "rect tool"],
    icon: "Square",
    shortcut: same("M"),
    keyTips: shapeKeyTips,
    location: {
      description:
        "The square icon in the toolbar. The other shape tools are hidden underneath it.",
    },
    purpose: "Draw rectangles and squares.",
    explanation:
      "Drag diagonally to draw a rectangle. Hold Shift for a perfect square. Rectangles are ‘live shapes’, so you can later change their width, height and corner roundness exactly in the Properties or Transform panel, or by dragging the small corner widgets.",
    steps: [
      "Press M to choose the Rectangle Tool.",
      "Drag diagonally on the artboard. Hold Shift for a square.",
      "Let go to finish, then set the fill and stroke colours.",
      "For exact sizes, click once on the artboard (instead of dragging) and type the width and height.",
    ],
    settings: [
      {
        name: "Width / Height",
        description: "Exact size, set by clicking once or in the Properties panel.",
      },
      {
        name: "Corner radius",
        description:
          "Rounds the corners. Drag the corner widgets or type a value under Shape Properties.",
      },
    ],
    commonMistakes: [
      {
        mistake: "The rectangle isn’t quite square.",
        fix: "Hold Shift while dragging, or type equal width and height in the Properties panel.",
      },
      {
        mistake: "Releasing Shift before the mouse button, losing the constraint.",
        fix: "Let go of the mouse first, then the Shift key.",
      },
    ],
    tips: [
      "Drag one corner widget to round all corners; Alt/Option-click a widget to cycle corner styles.",
    ],
    examples: [
      "Drawing the background panel of a business card.",
      "Building a button shape with rounded corners.",
    ],
    related: ["rounded-rectangle", "ellipse", "polygon", "direct-selection"],
    versionNotes: [],
  },
  {
    slug: "rounded-rectangle",
    name: "Rounded Rectangle Tool",
    kind: "tool",
    category: "shapes",
    difficulty: "beginner",
    aliases: ["rounded rectangle", "rounded rectangle tool", "round rectangle"],
    icon: "RectangleHorizontal",
    shortcut: none,
    keyTips: [
      {
        keys: tipKeys.same("↑"),
        description: "While dragging, press the Up Arrow to make the corners rounder.",
      },
      {
        keys: tipKeys.same("↓"),
        description: "While dragging, press the Down Arrow to make the corners less round.",
      },
    ],
    location: {
      description: `Hidden under the Rectangle Tool. ${NESTED_HINT}`,
      nestedUnder: "rectangle",
    },
    purpose: "Draw rectangles with rounded corners.",
    explanation:
      "Works like the Rectangle Tool but the corners start rounded. You can change the roundness at any time with the corner widgets or the corner radius in the Properties panel.",
    steps: [
      "Press and hold the Rectangle Tool and choose Rounded Rectangle.",
      "Drag to draw. Press the Up or Down arrow keys while dragging to change the roundness.",
      "Adjust the corner radius later in the Properties panel.",
    ],
    settings: [{ name: "Corner Radius", description: "How round the corners are." }],
    commonMistakes: [
      {
        mistake: "Scaling the shape also changes how the corners look.",
        fix: "Check ‘Scale Corners’ in Preferences → General to choose whether corners scale with the shape.",
      },
    ],
    tips: ["You can also draw a normal rectangle and drag its corner widgets inwards."],
    examples: ["Drawing an app icon background."],
    related: ["rectangle", "direct-selection"],
    versionNotes: [],
  },
  {
    slug: "ellipse",
    name: "Ellipse Tool",
    kind: "tool",
    category: "shapes",
    difficulty: "beginner",
    aliases: ["ellipse", "ellipse tool", "circle tool", "oval tool", "circle"],
    icon: "Circle",
    shortcut: same("L"),
    keyTips: shapeKeyTips,
    location: {
      description: `Hidden under the Rectangle Tool. ${NESTED_HINT}`,
      nestedUnder: "rectangle",
    },
    purpose: "Draw ovals and perfect circles.",
    explanation:
      "Drag to draw an oval. Hold Shift for a perfect circle, and Alt (Option on Mac) to draw it from the centre outwards. Ellipses are live shapes: drag the small pie widget on the side to turn the circle into a pie or arc segment.",
    steps: [
      "Press L to choose the Ellipse Tool.",
      "Hold Shift and drag to draw a perfect circle.",
      "Let go of the mouse first, then Shift.",
      "Set the fill and stroke colours in the Properties panel.",
    ],
    settings: [
      {
        name: "Pie Start / End Angle",
        description: "Turns the ellipse into a pie slice. Found under Shape Properties.",
      },
    ],
    commonMistakes: [
      {
        mistake: "The circle ends up slightly oval.",
        fix: "Hold Shift until after you release the mouse, or set equal width and height in the Properties panel.",
      },
      {
        mistake: "The circle isn’t centred where you wanted.",
        fix: "Hold Alt (Option) to draw from the centre, or use the Align panel afterwards.",
      },
    ],
    tips: ["Click once with the tool to type an exact width and height."],
    examples: ["Drawing the centre of a flower.", "Making round dots for a pattern."],
    related: ["rectangle", "polygon", "align", "shape-builder"],
    versionNotes: [],
  },
  {
    slug: "polygon",
    name: "Polygon Tool",
    kind: "tool",
    category: "shapes",
    difficulty: "beginner",
    aliases: ["polygon", "polygon tool", "triangle tool", "hexagon tool", "triangle"],
    icon: "Hexagon",
    shortcut: none,
    keyTips: [
      { keys: tipKeys.same("↑"), description: "While dragging, press the Up Arrow to add sides." },
      {
        keys: tipKeys.same("↓"),
        description:
          "While dragging, press the Down Arrow to remove sides (minimum 3 for a triangle).",
      },
      { keys: tipKeys.same("Shift"), description: "Hold Shift to keep the polygon upright." },
    ],
    location: {
      description: `Hidden under the Rectangle Tool. ${NESTED_HINT}`,
      nestedUnder: "rectangle",
    },
    purpose: "Draw shapes with equal sides, such as triangles and hexagons.",
    explanation:
      "The Polygon Tool always draws from the centre outwards. Press the arrow keys while dragging to change the number of sides, or click once to type an exact radius and side count. Polygons are live shapes, so you can change the side count later with the side widget or in Shape Properties.",
    steps: [
      "Press and hold the Rectangle Tool and choose Polygon.",
      "Drag from where you want the centre.",
      "Press the Down Arrow while dragging until you have the number of sides you want.",
      "Hold Shift to keep it straight, then let go.",
    ],
    settings: [
      { name: "Radius", description: "Distance from the centre to each corner." },
      { name: "Sides", description: "How many sides — 3 makes a triangle." },
    ],
    commonMistakes: [
      {
        mistake: "The shape comes out tilted.",
        fix: "Hold Shift while dragging to keep it upright.",
      },
    ],
    tips: [],
    examples: ["Drawing a triangle for a play button icon."],
    related: ["rectangle", "star", "ellipse"],
    versionNotes: [],
  },
  {
    slug: "star",
    name: "Star Tool",
    kind: "tool",
    category: "shapes",
    difficulty: "beginner",
    aliases: ["star", "star tool"],
    icon: "Star",
    shortcut: none,
    keyTips: [
      {
        keys: tipKeys.same("↑"),
        description: "While dragging, press the Up or Down Arrow to change the number of points.",
      },
      {
        keys: tipKeys.mod(),
        description: "Hold Ctrl (Cmd on Mac) while dragging to change how deep the points are.",
      },
    ],
    location: {
      description: `Hidden under the Rectangle Tool. ${NESTED_HINT}`,
      nestedUnder: "rectangle",
    },
    purpose: "Draw star shapes with any number of points.",
    explanation:
      "Drag from the centre to draw a star. Use the arrow keys while dragging to change the number of points. Click once to enter two radii — the outer one sets the tip length and the inner one sets how deep the dips are.",
    steps: [
      "Press and hold the Rectangle Tool and choose Star.",
      "Drag from the centre outwards. Hold Shift to keep it upright.",
      "Press the arrow keys while dragging to add or remove points.",
    ],
    settings: [
      {
        name: "Radius 1 / Radius 2",
        description: "Outer and inner radius. A bigger gap gives sharper points.",
      },
      { name: "Points", description: "Number of points on the star." },
    ],
    commonMistakes: [
      {
        mistake: "The star looks too thin or spiky.",
        fix: "Click once with the tool and increase Radius 2.",
      },
    ],
    tips: [],
    examples: ["Making a rating star or a sparkle accent."],
    related: ["polygon", "rectangle"],
    versionNotes: [],
  },
  {
    slug: "artboard",
    name: "Artboard Tool",
    kind: "tool",
    category: "organise",
    difficulty: "beginner",
    aliases: ["artboard", "artboard tool", "canvas size", "page size"],
    icon: "Frame",
    shortcut: { windows: ["Shift", "O"], mac: ["Shift", "O"] },
    keyTips: [],
    location: {
      description: `In the toolbar, shown as a frame with crossed corners. ${ADVANCED_TOOLBAR_HINT}`,
    },
    purpose: "Create, resize and move artboards (the printable/exportable pages).",
    explanation:
      "An artboard is the page your design sits on — only what’s on the artboard is exported or printed. Use the Artboard Tool to resize it by dragging its edges, draw new artboards, or set an exact size from presets in the Properties panel.",
    steps: [
      "Press Shift+O to choose the Artboard Tool.",
      "Drag the edges of the current artboard to resize it, or type a width and height in the Properties panel.",
      "Drag on empty canvas to draw an additional artboard.",
      "Press Esc or choose another tool to leave artboard editing.",
    ],
    settings: [
      {
        name: "Presets",
        description: "Standard sizes such as A4, Letter or social media formats.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Moving the artboard also moves the artwork on it.",
        fix: "Turn off ‘Move/Copy Artwork with Artboard’ in the Control bar or Properties panel first.",
      },
    ],
    tips: ["Object → Artboards → Fit to Artwork Bounds shrinks the artboard to fit your design."],
    examples: ["Setting up a 1080 × 1080 px artboard for an Instagram post."],
    related: ["hand", "zoom", "align"],
    versionNotes: [],
  },
];
