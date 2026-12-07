import type { GlossaryEntry } from "./schema";

/** Beginner vocabulary used across tutorials. `related` holds tool slugs. */
export const GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: "Vector",
    definition:
      "Artwork made of mathematically described paths rather than pixels, so it stays sharp at any size. Everything you draw in Illustrator is vector.",
    related: [],
  },
  {
    term: "Anchor point",
    definition:
      "A point on a path that controls its shape. Corner points make sharp turns; smooth points make curves.",
    related: ["direct-selection", "pen", "anchor-point"],
  },
  {
    term: "Path",
    definition:
      "A line made of anchor points joined by segments. Paths can be open (a line) or closed (a shape).",
    related: ["pen", "direct-selection"],
  },
  {
    term: "Open path",
    definition: "A path whose ends don’t meet, like a single line or an arc.",
    related: ["pen", "line-segment"],
  },
  {
    term: "Closed path",
    definition: "A path whose start and end points join, forming a shape that can be filled.",
    related: ["pen", "rectangle"],
  },
  {
    term: "Direction handle",
    definition:
      "The thin line with a dot that sticks out of a smooth anchor point. Dragging it changes the curve.",
    related: ["direct-selection", "pen"],
  },
  {
    term: "Fill",
    definition: "The colour, gradient or pattern inside a shape.",
    related: ["fill-and-stroke", "swatches"],
  },
  {
    term: "Stroke",
    definition: "The outline of a path, with its own colour and thickness (weight).",
    related: ["fill-and-stroke", "stroke"],
  },
  {
    term: "Artboard",
    definition:
      "The page area of your document. Only artwork on an artboard is exported or printed.",
    related: ["artboard"],
  },
  {
    term: "Layer",
    definition: "A container that holds objects and controls stacking, visibility and locking.",
    related: ["layers"],
  },
  {
    term: "Group",
    definition: "Objects joined together so they select and move as one.",
    related: ["group", "group-selection"],
  },
  {
    term: "Bounding box",
    definition:
      "The rectangle with handles that appears around selected objects for moving and resizing.",
    related: ["selection"],
  },
  {
    term: "Isolation Mode",
    definition:
      "A mode entered by double-clicking a group, where you can edit inside it while everything else is dimmed. Press Esc to leave.",
    related: ["group"],
  },
  {
    term: "Live shape",
    definition:
      "A rectangle, ellipse or polygon that remembers its properties, so you can change size, corners or sides later.",
    related: ["rectangle", "ellipse", "polygon"],
  },
  {
    term: "Compound path",
    definition:
      "Two or more paths treated as one object, where overlaps become holes — like the centre of the letter O.",
    related: ["pathfinder"],
  },
  {
    term: "Smart Guides",
    definition:
      "Temporary pink guides and labels that help you snap and align while you drag. Toggle with Ctrl+U (Cmd+U).",
    related: ["align"],
  },
  {
    term: "Swatch",
    definition: "A saved colour, gradient or pattern in the Swatches panel.",
    related: ["swatches"],
  },
  {
    term: "Opacity",
    definition: "How solid an object looks: 100% is fully solid, 0% is invisible.",
    related: ["transparency"],
  },
  {
    term: "Outline mode",
    definition:
      "A view (Ctrl+Y / Cmd+Y) that shows only the paths without colour — handy for finding hidden or tiny objects.",
    related: ["direct-selection"],
  },
  {
    term: "Raster image",
    definition: "An image made of pixels, such as a photo or JPG. It becomes blurry when enlarged.",
    related: ["image-trace"],
  },
  {
    term: "Expand",
    definition: "Turning a live effect, brush, blend or trace into ordinary editable shapes.",
    related: ["image-trace", "blend", "outline-stroke"],
  },
  {
    term: "Toolbar",
    definition:
      "The column of tools on the left. The Basic toolbar shows fewer tools; Window → Toolbars → Advanced shows them all.",
    related: [],
  },
  {
    term: "Properties panel",
    definition:
      "A panel that shows the most useful settings for whatever is selected. Open it from Window → Properties.",
    related: [],
  },
];
