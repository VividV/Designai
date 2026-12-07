import { ADVANCED_TOOLBAR_HINT, NESTED_HINT, same, tipKeys, type ToolEntry } from "./helpers";

export const drawingTools: ToolEntry[] = [
  {
    slug: "pen",
    name: "Pen Tool",
    kind: "tool",
    category: "drawing",
    difficulty: "intermediate",
    aliases: ["pen", "pen tool", "bezier tool", "p tool"],
    icon: "PenTool",
    shortcut: same("P"),
    keyTips: [
      {
        keys: tipKeys.same("Shift"),
        description: "Hold Shift while clicking to keep lines at 0°, 45° or 90°.",
      },
      {
        keys: tipKeys.alt(),
        description:
          "Hold Alt (Option on Mac) over the last anchor point and drag to break the handle for a sharp turn.",
      },
      {
        keys: tipKeys.mod(),
        description: "Hold Ctrl (Cmd on Mac) and click away from the path to finish an open path.",
      },
      { keys: tipKeys.same("Esc"), description: "Press Esc to stop drawing the current path." },
    ],
    location: {
      description: "The fountain-pen nib icon in the toolbar, below the selection arrows.",
    },
    purpose: "Draw precise straight lines and smooth curves by placing anchor points.",
    explanation:
      "The Pen Tool draws a path one anchor point at a time. Click to place a corner point (straight lines between clicks). Click and drag to place a smooth point — the drag pulls out direction handles that bend the line into a curve. Click back on the first point to close the shape. It takes practice, so start with simple shapes and keep the number of points low.",
    steps: [
      "Press P to select the Pen Tool.",
      "Set the fill to None and pick a stroke colour so you can see the path clearly.",
      "Click once to place your first anchor point, then click elsewhere to draw a straight line.",
      "Click and drag (don’t just click) to create a curve. Drag in the direction you want the curve to travel.",
      "Hover over the first point until a small circle appears next to the pen, then click to close the shape.",
      "Press Esc or switch tools when you’re done.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "The path fills with colour as you draw, hiding what you’re doing.",
        fix: "Set Fill to None (press / with the fill swatch active) and use a visible stroke while drawing.",
      },
      {
        mistake: "Using too many anchor points, giving a lumpy curve.",
        fix: "Use fewer points and longer drag handles. Place points at the start and end of each curve, not along it.",
      },
      {
        mistake: "The next click keeps connecting to the previous path.",
        fix: "Press Esc (or Ctrl/Cmd-click on empty space) to end the current path before starting a new one.",
      },
      {
        mistake: "Dragging handles the wrong way, making loops.",
        fix: "Undo (Ctrl+Z / Cmd+Z) and drag in the direction the line should continue.",
      },
    ],
    tips: [
      "Try the Curvature Tool first if the Pen feels hard — it makes smooth curves from simple clicks.",
      "Hover over a path with the Pen to add (+) or remove (−) points automatically.",
    ],
    examples: [
      "Tracing the outline of a leaf from a reference image.",
      "Drawing a custom speech bubble with a pointed tail.",
    ],
    related: [
      "curvature",
      "direct-selection",
      "anchor-point",
      "add-anchor-point",
      "delete-anchor-point",
    ],
    versionNotes: [
      {
        appliesTo: { min: 2023 },
        note: "A small Contextual Task Bar may appear under your path with quick actions. You can hide it from Window → Contextual Task Bar.",
      },
    ],
  },
  {
    slug: "curvature",
    name: "Curvature Tool",
    kind: "tool",
    category: "drawing",
    difficulty: "beginner",
    aliases: ["curvature", "curvature tool", "curve tool"],
    icon: "Spline",
    shortcut: { windows: ["Shift", "~"], mac: ["Shift", "~"] },
    keyTips: [
      {
        keys: tipKeys.alt(),
        description:
          "Hold Alt (Option on Mac) and click to place a sharp corner point instead of a smooth one.",
      },
      { keys: tipKeys.same("Esc"), description: "Press Esc to finish the path." },
    ],
    location: {
      description:
        "In the toolbar near the Pen Tool, shown as a pen drawing a curved line. " + NESTED_HINT,
    },
    purpose: "Draw smooth curves just by clicking — Illustrator works out the handles for you.",
    explanation:
      "The Curvature Tool is the friendliest way to draw curved paths. Each click adds a point, and Illustrator automatically bends the line smoothly through the points. You can drag any point afterwards to reshape the curve, double-click a point to switch it between smooth and corner, and select a point and press Delete to remove it.",
    steps: [
      "Press Shift+~ or choose the Curvature Tool.",
      "Click to place your first point, then click again — you’ll see a preview of the curve following your mouse.",
      "Keep clicking around the shape you want; the curve flows smoothly through each point.",
      "Double-click a point (or Alt/Option-click when placing it) to make a sharp corner.",
      "Click the first point to close the shape, or press Esc to leave it open.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Placing points too close together, making wobbly curves.",
        fix: "Space points out and only place them where the curve changes direction.",
      },
      {
        mistake: "Expecting a corner but getting a smooth bend.",
        fix: "Double-click that point to turn it into a corner point.",
      },
    ],
    tips: ["You can also use the Curvature Tool to reshape paths drawn with the Pen Tool."],
    examples: [
      "Drawing a wavy line for a background.",
      "Drawing the rounded body of a cartoon cloud.",
    ],
    related: ["pen", "direct-selection", "pencil"],
    since: 2014,
    versionNotes: [
      {
        appliesTo: { max: 2013 },
        note: "The Curvature Tool doesn’t exist in Illustrator CS6 or earlier — use the Pen Tool instead.",
      },
    ],
    reviewNote:
      "Confirm toolbar grouping (own slot vs nested with Pen) in the current Basic and Advanced toolbars.",
  },
  {
    slug: "add-anchor-point",
    name: "Add Anchor Point Tool",
    kind: "tool",
    category: "drawing",
    difficulty: "beginner",
    aliases: ["add anchor point", "add anchor point tool", "add point"],
    icon: "CirclePlus",
    shortcut: same("+"),
    keyTips: [],
    location: { description: `Hidden under the Pen Tool. ${NESTED_HINT}`, nestedUnder: "pen" },
    purpose: "Add a new anchor point to an existing path.",
    explanation:
      "Sometimes a path needs an extra point so you can bend or move one part of it. Click anywhere on a selected path with this tool to add a point without changing the shape. Then reshape it with the Direct Selection Tool.",
    steps: [
      "Select the path with the Selection Tool (V).",
      "Press + or choose Add Anchor Point Tool from under the Pen Tool.",
      "Click on the path where you need a new point.",
      "Switch to the Direct Selection Tool (A) and drag the new point to reshape.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Clicking beside the path and nothing happens.",
        fix: "Zoom in and click exactly on the path line.",
      },
    ],
    tips: ["Object → Path → Add Anchor Points adds a point halfway between every existing pair."],
    examples: [
      "Adding a point to the middle of a rectangle’s top edge to pull it up into a house roof.",
    ],
    related: ["pen", "delete-anchor-point", "direct-selection"],
    versionNotes: [],
  },
  {
    slug: "delete-anchor-point",
    name: "Delete Anchor Point Tool",
    kind: "tool",
    category: "drawing",
    difficulty: "beginner",
    aliases: ["delete anchor point", "delete anchor point tool", "remove anchor point"],
    icon: "CircleMinus",
    shortcut: same("-"),
    keyTips: [],
    location: { description: `Hidden under the Pen Tool. ${NESTED_HINT}`, nestedUnder: "pen" },
    purpose: "Remove an anchor point while keeping the path joined.",
    explanation:
      "Clicking an anchor point with this tool removes it and reconnects the path through the neighbouring points, which simplifies shapes. This is different from pressing Delete, which removes the point and breaks the path open.",
    steps: [
      "Select the path.",
      "Press - or choose Delete Anchor Point Tool from under the Pen Tool.",
      "Click an anchor point to remove it.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Pressing the Delete key on a point and ending up with a gap in the shape.",
        fix: "Undo, then use the Delete Anchor Point Tool so the path stays closed.",
      },
    ],
    tips: ["Object → Path → Simplify removes many unnecessary points at once."],
    examples: ["Turning a square into a triangle by deleting one corner point."],
    related: ["pen", "add-anchor-point", "direct-selection"],
    versionNotes: [],
  },
  {
    slug: "anchor-point",
    name: "Anchor Point Tool",
    kind: "tool",
    category: "drawing",
    difficulty: "intermediate",
    aliases: [
      "anchor point tool",
      "convert anchor point",
      "convert anchor point tool",
      "convert point",
    ],
    icon: "ChevronUp",
    shortcut: { windows: ["Shift", "C"], mac: ["Shift", "C"] },
    keyTips: [],
    location: {
      description: `Hidden under the Pen Tool, shown as an angled caret. ${NESTED_HINT}`,
      nestedUnder: "pen",
    },
    purpose: "Switch anchor points between sharp corners and smooth curves.",
    explanation:
      "Click a smooth point with the Anchor Point Tool to turn it into a sharp corner. Drag from a corner point to pull out handles and make it smooth. You can also drag a single handle to change only one side of a curve.",
    steps: [
      "Select the path with the Direct Selection Tool (A).",
      "Press Shift+C to choose the Anchor Point Tool.",
      "Click a smooth point to make it a corner.",
      "Drag out from a corner point to make it smooth.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Dragging the point itself instead of its handle.",
        fix: "Drag from the round end of the handle to change only one side of the curve.",
      },
    ],
    tips: [
      "The Convert buttons in the Control bar or Properties panel do the same job when points are selected.",
    ],
    examples: ["Sharpening the top of a heart shape."],
    related: ["pen", "direct-selection", "curvature"],
    versionNotes: [],
  },
  {
    slug: "pencil",
    name: "Pencil Tool",
    kind: "tool",
    category: "drawing",
    difficulty: "beginner",
    aliases: ["pencil", "pencil tool", "freehand"],
    icon: "Pencil",
    shortcut: same("N"),
    keyTips: [
      {
        keys: tipKeys.alt(),
        description: "Hold Alt (Option on Mac) while drawing to make a straight line segment.",
      },
    ],
    location: {
      description: `In the toolbar, grouped with the Shaper Tool. ${ADVANCED_TOOLBAR_HINT}`,
    },
    purpose: "Draw freehand paths as if sketching with a pencil.",
    explanation:
      "Drag to draw a loose, freehand path. Illustrator smooths it out and adds anchor points for you. Draw over part of an existing selected path to redraw that section. Double-click the tool to make the result smoother or more accurate.",
    steps: [
      "Press N to choose the Pencil Tool.",
      "Set Fill to None and choose a stroke colour.",
      "Drag to draw your line.",
      "To fix part of the line, keep it selected and draw over that part again.",
    ],
    settings: [
      {
        name: "Fidelity",
        description:
          "Slide towards Smooth for flowing lines with fewer points, or Accurate to follow your hand closely.",
      },
      {
        name: "Edit selected paths",
        description:
          "When on, drawing near a selected path redraws it instead of starting a new one.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Accidentally changing an existing line when you meant to start a new one.",
        fix: "Deselect first (Ctrl+Shift+A / Cmd+Shift+A) before drawing a new line.",
      },
    ],
    tips: ["A drawing tablet makes the Pencil much easier to control."],
    examples: ["Sketching loose hand-drawn doodles around a poster title."],
    related: ["paintbrush", "blob-brush", "curvature", "shaper"],
    versionNotes: [],
  },
  {
    slug: "shaper",
    name: "Shaper Tool",
    kind: "tool",
    category: "drawing",
    difficulty: "beginner",
    aliases: ["shaper", "shaper tool"],
    icon: "Shapes",
    shortcut: { windows: ["Shift", "N"], mac: ["Shift", "N"] },
    keyTips: [],
    location: { description: `In the toolbar, grouped with the Pencil Tool. ${NESTED_HINT}` },
    purpose:
      "Turn rough hand-drawn gestures into clean shapes, and scribble to combine or delete parts.",
    explanation:
      "Draw a rough circle, rectangle, triangle or line and the Shaper Tool replaces it with a clean geometric shape. Scribble over overlapping shapes to cut out or merge areas — a quick, gestural way to build simple shapes.",
    steps: [
      "Press Shift+N to choose the Shaper Tool.",
      "Roughly draw a rectangle, circle or polygon — it becomes a perfect shape.",
      "Scribble across an overlap to remove it, or from an overlap into a shape to merge them.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Shapes don’t snap to perfect geometry.",
        fix: "Draw a little slower and close your gesture; very messy marks aren’t recognised.",
      },
    ],
    tips: [],
    examples: ["Quickly sketching the basic shapes of an icon on a tablet."],
    related: ["pencil", "shape-builder", "rectangle", "ellipse"],
    since: 2015,
    versionNotes: [
      {
        appliesTo: { max: 2014 },
        note: "The Shaper Tool isn’t available before Illustrator CC 2015.",
      },
    ],
  },
  {
    slug: "paintbrush",
    name: "Paintbrush Tool",
    kind: "tool",
    category: "drawing",
    difficulty: "beginner",
    aliases: ["paintbrush", "paintbrush tool", "brush tool", "brush"],
    icon: "Paintbrush",
    shortcut: same("B"),
    keyTips: [
      { keys: tipKeys.same("]"), description: "Press ] to make the brush stroke thicker." },
      { keys: tipKeys.same("["), description: "Press [ to make the brush stroke thinner." },
    ],
    location: {
      description: "The paintbrush icon in the toolbar, grouped with the Blob Brush Tool.",
    },
    purpose: "Draw freehand strokes that use a brush style from the Brushes panel.",
    explanation:
      "The Paintbrush draws a path like the Pencil, but applies a brush style to its stroke — calligraphic, art, scatter or pattern brushes. The result is still an editable path with a stroke, so you can change the brush later in the Brushes panel (F5).",
    steps: [
      "Press B to choose the Paintbrush Tool.",
      "Open Window → Brushes (F5) and pick a brush.",
      "Set Fill to None and choose a stroke colour.",
      "Drag to paint.",
    ],
    settings: [{ name: "Fidelity", description: "How much Illustrator smooths your stroke." }],
    commonMistakes: [
      {
        mistake: "Brush strokes fill in with colour between the ends.",
        fix: "Set the fill to None before you start painting.",
      },
    ],
    tips: ["Use Object → Expand Appearance to turn a brush stroke into a normal filled shape."],
    examples: ["Adding brushy, hand-lettered underlines to a title."],
    related: ["blob-brush", "pencil", "stroke"],
    versionNotes: [],
  },
  {
    slug: "blob-brush",
    name: "Blob Brush Tool",
    kind: "tool",
    category: "drawing",
    difficulty: "beginner",
    aliases: ["blob brush", "blob brush tool"],
    icon: "Brush",
    shortcut: { windows: ["Shift", "B"], mac: ["Shift", "B"] },
    keyTips: [{ keys: tipKeys.same("]"), description: "Press ] or [ to change the brush size." }],
    location: {
      description: `Hidden under the Paintbrush Tool. ${NESTED_HINT}`,
      nestedUnder: "paintbrush",
    },
    purpose: "Paint filled shapes that merge together, like painting with a marker.",
    explanation:
      "Unlike the Paintbrush, the Blob Brush creates filled shapes with no stroke. Overlapping strokes of the same colour merge into one shape, which makes it great for painting solid areas and then cleaning up edges with the Eraser.",
    steps: [
      "Press Shift+B to choose the Blob Brush.",
      "Choose a stroke colour (it becomes the fill of the new shape).",
      "Paint — strokes of the same colour join into one shape.",
    ],
    settings: [
      { name: "Size", description: "The diameter of the brush." },
      {
        name: "Merge Only with Selection",
        description: "Only join with shapes that are currently selected.",
      },
    ],
    commonMistakes: [
      {
        mistake: "New strokes merge into shapes you wanted to keep separate.",
        fix: "Use a different colour, or turn on Merge Only with Selection in the tool’s options.",
      },
    ],
    tips: [],
    examples: ["Painting the solid shadows on a character."],
    related: ["paintbrush", "eraser", "shape-builder"],
    versionNotes: [],
  },
  {
    slug: "line-segment",
    name: "Line Segment Tool",
    kind: "tool",
    category: "drawing",
    difficulty: "beginner",
    aliases: ["line", "line tool", "line segment", "line segment tool"],
    icon: "Slash",
    shortcut: same("\\"),
    keyTips: [
      {
        keys: tipKeys.same("Shift"),
        description: "Hold Shift to keep the line horizontal, vertical or at 45°.",
      },
    ],
    location: { description: "The diagonal line icon in the toolbar." },
    purpose: "Draw straight lines.",
    explanation:
      "Drag to draw one straight line from where you start to where you let go. The line uses the current stroke colour and weight. Click once instead of dragging to enter an exact length and angle.",
    steps: [
      "Press \\ (backslash) to choose the Line Segment Tool.",
      "Drag on the artboard. Hold Shift for a perfectly straight horizontal or vertical line.",
      "Change the thickness in the Stroke panel or Properties panel.",
    ],
    settings: [
      { name: "Length", description: "Exact length of the line (click once to open the dialog)." },
      { name: "Angle", description: "Exact angle of the line." },
    ],
    commonMistakes: [
      {
        mistake: "Drawing a line but it’s invisible.",
        fix: "Lines have no fill — make sure the stroke has a colour and a weight above 0.",
      },
    ],
    tips: [],
    examples: ["Drawing a divider line between sections of a flyer."],
    related: ["pen", "stroke"],
    versionNotes: [],
  },
  {
    slug: "eraser",
    name: "Eraser Tool",
    kind: "tool",
    category: "drawing",
    difficulty: "beginner",
    aliases: ["eraser", "eraser tool"],
    icon: "Eraser",
    shortcut: { windows: ["Shift", "E"], mac: ["Shift", "E"] },
    keyTips: [
      {
        keys: tipKeys.alt(),
        description: "Hold Alt (Option on Mac) and drag a rectangle to erase everything inside it.",
      },
      { keys: tipKeys.same("]"), description: "Press ] or [ to change the eraser size." },
    ],
    location: {
      description: `In the toolbar, grouped with the Scissors and Knife tools. ${NESTED_HINT}`,
    },
    purpose: "Rub out parts of vector shapes.",
    explanation:
      "Drag over shapes to erase parts of them. Illustrator cuts the shapes and closes the new edges, so the result is still clean vector shapes. If something is selected, only that is erased; otherwise everything under the eraser is affected.",
    steps: [
      "Select the shape you want to erase (to protect everything else).",
      "Press Shift+E to choose the Eraser.",
      "Drag across the part you want to remove.",
    ],
    settings: [
      { name: "Size", description: "Diameter of the eraser. Double-click the tool to change it." },
    ],
    commonMistakes: [
      {
        mistake: "Erasing parts of other objects by accident.",
        fix: "Select only the object you want to erase first.",
      },
    ],
    tips: [],
    examples: ["Cutting a gap into a circle to make a stylised ‘C’."],
    related: ["scissors", "blob-brush", "shape-builder"],
    versionNotes: [],
  },
  {
    slug: "scissors",
    name: "Scissors Tool",
    kind: "tool",
    category: "drawing",
    difficulty: "beginner",
    aliases: ["scissors", "scissors tool", "cut path"],
    icon: "Scissors",
    shortcut: same("C"),
    keyTips: [],
    location: {
      description: `Hidden under the Eraser Tool. ${NESTED_HINT}`,
      nestedUnder: "eraser",
    },
    purpose: "Cut a path at a point so it splits into separate pieces.",
    explanation:
      "Click on a path with the Scissors to cut it at that spot. Click a second spot on a closed shape to split it into two separate open paths. It’s useful for removing a section of an outline.",
    steps: [
      "Press C to choose the Scissors Tool.",
      "Click on the path where you want to cut.",
      "Click a second point if you want to split a closed shape into two pieces.",
      "Use the Selection Tool to move or delete the pieces.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "The cut pieces still look like one shape.",
        fix: "They are separate paths now — click one with the Selection Tool and move it to check.",
      },
    ],
    tips: [],
    examples: ["Cutting a circle’s outline in half to make an arch."],
    related: ["eraser", "direct-selection"],
    versionNotes: [],
  },
];
