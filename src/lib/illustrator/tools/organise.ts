import { mod, same, shiftMod, tipKeys, type ToolEntry } from "./helpers";

export const organiseTools: ToolEntry[] = [
  {
    slug: "group",
    name: "Group and Ungroup",
    kind: "command",
    category: "organise",
    difficulty: "beginner",
    aliases: ["group", "ungroup", "group objects"],
    icon: "Group",
    shortcut: mod("G"),
    keyTips: [{ keys: tipKeys.shiftMod("G"), description: "Ungroup the selected group." }],
    location: {
      description: "Object menu → Group, or right-click selected objects and choose Group.",
      menu: ["Object", "Group"],
    },
    purpose: "Keep several objects together so they move and scale as one.",
    explanation:
      "Grouping ties objects together, so clicking any one of them with the Selection Tool selects them all. Use it once a part of your design is finished — for example, all the shapes in an icon — so you don’t accidentally move one piece.",
    steps: [
      "Select the objects with the Selection Tool (drag a box around them or Shift-click).",
      "Press Ctrl+G (Cmd+G on Mac).",
      "To edit one object inside, double-click the group to enter Isolation Mode; press Esc when done.",
      "To separate them again, press Shift+Ctrl+G (Shift+Cmd+G).",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Grouped objects jump to a different layer.",
        fix: "Groups move to the layer of the topmost object. Check the Layers panel.",
      },
      {
        mistake: "Ungrouping many times breaks a design apart completely.",
        fix: "Use Isolation Mode or the Group Selection Tool instead of ungrouping.",
      },
    ],
    tips: [],
    examples: ["Grouping all the parts of a flower before moving it."],
    related: ["selection", "group-selection", "layers", "align"],
    versionNotes: [],
  },
  {
    slug: "arrange",
    name: "Arrange (Stacking Order)",
    kind: "command",
    category: "organise",
    difficulty: "beginner",
    aliases: [
      "arrange",
      "bring to front",
      "send to back",
      "bring forward",
      "send backward",
      "stacking order",
    ],
    icon: "ArrowUpToLine",
    shortcut: shiftMod("]"),
    keyTips: [
      { keys: tipKeys.mod("]"), description: "Bring Forward — up one level." },
      { keys: tipKeys.mod("["), description: "Send Backward — down one level." },
      {
        keys: tipKeys.shiftMod("["),
        description: "Send to Back — behind everything on the layer.",
      },
    ],
    location: {
      description: "Object menu → Arrange, or right-click → Arrange.",
      menu: ["Object", "Arrange"],
    },
    purpose: "Change which objects sit in front of or behind others.",
    explanation:
      "Objects in Illustrator are stacked like paper cut-outs: newer objects sit on top. Arrange moves the selected object up or down that stack. Bring to Front puts it on top of everything on its layer; Send to Back puts it behind everything.",
    steps: [
      "Select the object.",
      "Press Shift+Ctrl+] (Shift+Cmd+]) to bring it to the front, or Shift+Ctrl+[ (Shift+Cmd+[) to send it to the back.",
      "Use Ctrl+] / Ctrl+[ (Cmd on Mac) to move it one step at a time.",
    ],
    settings: [],
    commonMistakes: [
      {
        mistake: "Bring to Front doesn’t put the object above something.",
        fix: "That object is on a higher layer. Move it in the Layers panel instead.",
      },
    ],
    tips: [],
    examples: ["Sending a background rectangle behind all the other artwork."],
    related: ["layers", "group", "clipping-mask"],
    versionNotes: [],
  },
  {
    slug: "layers",
    name: "Layers Panel",
    kind: "panel",
    category: "organise",
    difficulty: "beginner",
    aliases: ["layers", "layers panel", "layer", "lock layer", "hide layer"],
    icon: "Layers",
    shortcut: same("F7"),
    keyTips: [
      { keys: tipKeys.mod("2"), description: "Lock the selected objects." },
      { keys: tipKeys.mod("3"), description: "Hide the selected objects." },
    ],
    location: { description: "Window menu → Layers.", menu: ["Window", "Layers"] },
    purpose: "Organise, hide, lock and reorder parts of your design.",
    explanation:
      "Layers are like clear sheets stacked on top of each other. Put your reference image on its own locked layer, and your artwork on a layer above it. Click the eye icon to hide a layer, and the empty box next to it to lock it so you can’t move it by accident. Expand a layer with its arrow to see every object inside.",
    steps: [
      "Open Window → Layers (F7).",
      "Click the Create New Layer button (+) at the bottom of the panel.",
      "Double-click a layer name to rename it (e.g. ‘Reference’, ‘Artwork’).",
      "Click in the column next to the eye icon to lock a layer.",
      "Drag layers up or down to change what appears on top.",
    ],
    settings: [
      {
        name: "Template",
        description: "Layer option that dims and locks a placed reference for tracing.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Accidentally moving the reference image while drawing.",
        fix: "Put the reference on its own layer and lock it.",
      },
      {
        mistake: "New shapes appear on the wrong layer.",
        fix: "Click the layer you want before drawing — new objects go on the active layer.",
      },
    ],
    tips: ["Alt-click (Option-click) an eye icon to hide every other layer."],
    examples: ["Keeping the reference, sketch and final artwork on three separate layers."],
    related: ["arrange", "group", "selection"],
    versionNotes: [],
  },
  {
    slug: "align",
    name: "Align Panel",
    kind: "panel",
    category: "organise",
    difficulty: "beginner",
    aliases: [
      "align",
      "align panel",
      "distribute",
      "centre align",
      "center align",
      "align to artboard",
    ],
    icon: "AlignCenterHorizontal",
    shortcut: { windows: ["Shift", "F7"], mac: ["Shift", "F7"] },
    keyTips: [],
    location: {
      description: "Window menu → Align. Align buttons also appear in the Properties panel.",
      menu: ["Window", "Align"],
    },
    purpose: "Line objects up and space them evenly.",
    explanation:
      "Align moves selected objects so their edges or centres line up, and Distribute spaces them evenly. Choose what they align to: the whole selection, a key object (click one object again to make it the anchor), or the artboard — handy for centring a design on the page.",
    steps: [
      "Select the objects to align.",
      "Open Window → Align (Shift+F7).",
      "Choose Align To: Selection, Key Object or Artboard.",
      "Click a button such as Horizontal Align Center.",
    ],
    settings: [
      {
        name: "Align To",
        description: "Align relative to the selection, a key object, or the artboard.",
      },
      {
        name: "Distribute Spacing",
        description: "Set an exact gap between objects (needs a key object).",
      },
    ],
    commonMistakes: [
      {
        mistake: "Objects jump to the edge of the page instead of lining up with each other.",
        fix: "Align To is set to Artboard. Change it to Align to Selection.",
      },
      {
        mistake: "Only one object is selected and nothing happens.",
        fix: "Select two or more objects, or set Align To to Artboard.",
      },
    ],
    tips: ["Smart Guides (Ctrl+U / Cmd+U) show pink alignment hints while you drag."],
    examples: ["Centring a logo on the artboard.", "Spacing five icons evenly across a row."],
    related: ["selection", "group", "artboard"],
    versionNotes: [],
  },
];
