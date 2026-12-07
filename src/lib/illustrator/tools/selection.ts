import { ADVANCED_TOOLBAR_HINT, NESTED_HINT, none, same, tipKeys, type ToolEntry } from "./helpers";

export const selectionTools: ToolEntry[] = [
  {
    slug: "selection",
    name: "Selection Tool",
    kind: "tool",
    category: "selection",
    difficulty: "beginner",
    aliases: ["selection tool", "select tool", "black arrow", "move tool", "v tool"],
    icon: "MousePointer2",
    shortcut: same("V"),
    keyTips: [
      {
        keys: tipKeys.same("Shift"),
        description: "Hold Shift and click to add or remove objects from your selection.",
      },
      {
        keys: tipKeys.alt(),
        description: "Hold Alt (Option on Mac) while dragging to drag out a copy.",
      },
      { keys: tipKeys.mod("A"), description: "Select everything on unlocked layers." },
    ],
    location: {
      description:
        "The solid black arrow at the very top of the toolbar on the left of the screen.",
    },
    purpose: "Select, move and resize whole objects or groups.",
    explanation:
      "Think of the Selection Tool as your hand for picking things up. Click an object to select it — a box with small squares (the bounding box) appears around it. Drag to move it, or drag a corner square to resize it. It always selects the whole object or group, never individual points.",
    steps: [
      "Press V or click the black arrow at the top of the toolbar.",
      "Click an object to select it, or drag a box around several objects.",
      "Drag from inside the object to move it.",
      "Drag a corner handle to resize. Hold Shift while dragging to keep the proportions.",
      "Click an empty part of the artboard to deselect.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake:
          "Trying to change one corner or curve of a shape and moving the whole shape instead.",
        fix: "Use the Direct Selection Tool (A) to select individual anchor points.",
      },
      {
        mistake: "Resizing an object and accidentally squashing it.",
        fix: "Undo with Ctrl+Z (Cmd+Z on Mac), then hold Shift while dragging a corner handle.",
      },
      {
        mistake: "Clicking a shape but nothing gets selected.",
        fix: "The object may be locked, or on a locked layer. Check the Layers panel (F7) for a padlock icon.",
      },
    ],
    tips: [
      "If you don’t see the bounding box, choose View → Show Bounding Box.",
      "Double-click a group to enter Isolation Mode and edit inside it; press Esc to leave.",
    ],
    examples: [
      "Moving a petal into place around a flower centre.",
      "Scaling a finished logo mark up to fit the artboard.",
    ],
    related: ["direct-selection", "group-selection", "group", "align"],
    versionNotes: [],
  },
  {
    slug: "direct-selection",
    name: "Direct Selection Tool",
    kind: "tool",
    category: "selection",
    difficulty: "beginner",
    aliases: [
      "direct selection tool",
      "direct select",
      "white arrow",
      "a tool",
      "direct selection (a)",
    ],
    icon: "MousePointer",
    shortcut: same("A"),
    keyTips: [
      {
        keys: tipKeys.same("Shift"),
        description: "Hold Shift and click to select several anchor points.",
      },
    ],
    location: {
      description:
        "The white (hollow) arrow next to the black Selection Tool at the top of the toolbar.",
    },
    purpose: "Select and edit individual anchor points, handles and path segments.",
    explanation:
      "Every vector shape is made of anchor points joined by path segments. The Direct Selection Tool lets you grab just one point or segment so you can reshape the object — pull a corner out, move one side of a curve, or round off a single corner using the small circle widgets that appear on corners.",
    steps: [
      "Press A or click the white arrow.",
      "Click the edge of a shape to see its anchor points as small squares.",
      "Click one anchor point (it turns solid) and drag it to reshape the path.",
      "Drag a direction handle (the line with a dot on the end) to change the curve.",
      "Drag a corner widget (small circle inside a corner) to round that corner.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Clicking in the middle of a shape with no fill and selecting nothing.",
        fix: "Click directly on the path (the outline), or turn on View → Outline (Ctrl+Y / Cmd+Y) to see paths.",
      },
      {
        mistake: "Dragging the whole shape when you meant to move one point.",
        fix: "Click an empty area to deselect first, then click exactly on the single anchor point you want.",
      },
    ],
    tips: [
      "Selected anchor points are solid squares; unselected ones are hollow.",
      "Press Delete with a single point selected to remove that point and its connecting segments.",
    ],
    examples: [
      "Pulling the tip of a leaf shape to make it pointier.",
      "Rounding only the top corners of a rectangle for a tab shape.",
    ],
    related: ["selection", "pen", "anchor-point", "curvature"],
    versionNotes: [],
  },
  {
    slug: "group-selection",
    name: "Group Selection Tool",
    kind: "tool",
    category: "selection",
    difficulty: "intermediate",
    aliases: ["group selection tool", "group select", "white arrow with plus"],
    icon: "SquareMousePointer",
    shortcut: none,
    keyTips: [],
    location: {
      description: `Hidden under the Direct Selection Tool. ${NESTED_HINT}`,
      nestedUnder: "direct-selection",
    },
    purpose: "Select one object inside a group without ungrouping it.",
    explanation:
      "When objects are grouped, the Selection Tool picks up the whole group. The Group Selection Tool lets you click one object inside the group. Clicking again on the same object selects the next group level up — handy for nested groups.",
    steps: [
      "Press and hold the Direct Selection Tool and choose Group Selection.",
      "Click an object inside a group to select only that object.",
      "Click the same object again to add the group it belongs to.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Ungrouping everything just to change one shape’s colour.",
        fix: "Use the Group Selection Tool, or double-click the group with the Selection Tool to enter Isolation Mode.",
      },
    ],
    tips: [
      "Holding Alt (Option) with the Direct Selection Tool temporarily switches to this tool.",
    ],
    examples: ["Changing the colour of one petal in a grouped flower."],
    related: ["selection", "direct-selection", "group"],
    versionNotes: [],
  },
  {
    slug: "magic-wand",
    name: "Magic Wand Tool",
    kind: "tool",
    category: "selection",
    difficulty: "beginner",
    aliases: ["magic wand", "magic wand tool", "select same colour"],
    icon: "WandSparkles",
    shortcut: same("Y"),
    keyTips: [
      {
        keys: tipKeys.same("Shift"),
        description: "Hold Shift and click to add more matching objects.",
      },
    ],
    location: {
      description: `In the toolbar, usually near the Lasso Tool. ${ADVANCED_TOOLBAR_HINT}`,
    },
    purpose: "Select every object with a similar fill colour, stroke or opacity in one click.",
    explanation:
      "Click any object and the Magic Wand selects all other objects that share its fill colour (or other attributes you choose). It saves you clicking each shape one by one when you want to recolour or move all similar parts together.",
    steps: [
      "Press Y or click the Magic Wand.",
      "Click an object — all objects with a similar fill colour are selected.",
      "Double-click the tool to open its panel and choose what to match (fill, stroke, opacity) and how strict to be (Tolerance).",
    ],
    settings: [
      { name: "Fill Color", description: "Match objects with a similar fill colour." },
      {
        name: "Tolerance",
        description: "How similar colours must be. Lower numbers are stricter.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Selecting more objects than expected.",
        fix: "Double-click the tool and lower the Tolerance value.",
      },
    ],
    tips: ["Select → Same → Fill Color does a similar job from the menu."],
    examples: ["Selecting all the pink petals in a pattern to change them to coral at once."],
    related: ["selection", "lasso", "swatches"],
    versionNotes: [],
  },
  {
    slug: "lasso",
    name: "Lasso Tool",
    kind: "tool",
    category: "selection",
    difficulty: "beginner",
    aliases: ["lasso", "lasso tool"],
    icon: "Lasso",
    shortcut: same("Q"),
    keyTips: [],
    location: { description: `In the toolbar, near the Magic Wand. ${ADVANCED_TOOLBAR_HINT}` },
    purpose: "Select anchor points or objects by drawing a freehand loop around them.",
    explanation:
      "The Lasso lets you draw a loose loop around exactly the points you want, which is easier than a rectangle when points are scattered or overlap other artwork.",
    steps: [
      "Press Q or click the Lasso Tool.",
      "Drag a loop around the anchor points you want to select.",
      "Switch to the Direct Selection Tool (A) to move the selected points.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Selecting points from objects behind the one you meant.",
        fix: "Lock the objects you don’t want (Ctrl+2 / Cmd+2) before using the Lasso.",
      },
    ],
    tips: [],
    examples: ["Selecting just the top points of a wave shape to raise them together."],
    related: ["direct-selection", "magic-wand"],
    versionNotes: [],
  },
];
