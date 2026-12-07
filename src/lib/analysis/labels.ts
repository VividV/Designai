import type { AnalysisComponent, DesignAnalysis } from "./schema";

export const DESIGN_TYPE_LABEL: Record<DesignAnalysis["designType"], string> = {
  logo: "Logo",
  icon: "Icon",
  illustration: "Illustration",
  pattern: "Pattern",
  typography: "Lettering",
  poster: "Poster",
  badge: "Badge",
  character: "Character",
  social_graphic: "Social graphic",
  packaging: "Packaging",
  other: "Design",
};

export const GEOMETRY_LABEL: Record<AnalysisComponent["geometry"], string> = {
  rectangle: "Rectangle",
  rounded_rectangle: "Rounded rectangle",
  ellipse: "Circle / ellipse",
  polygon: "Polygon",
  star: "Star",
  line: "Line",
  freeform_curve: "Curved path",
  freeform_angular: "Angular path",
  compound: "Combined shape",
  text: "Text",
  mixed: "Mixed",
};

export const COLOUR_ROLE_LABEL: Record<DesignAnalysis["palette"][number]["role"], string> = {
  background: "Background",
  primary: "Main colour",
  secondary: "Second colour",
  accent: "Accent",
  outline: "Outline",
  text: "Text",
  shadow: "Shadow",
  highlight: "Highlight",
};

export const FONT_CATEGORY_LABEL: Record<
  DesignAnalysis["typography"][number]["fontCategory"],
  string
> = {
  sans_serif: "Sans serif",
  serif: "Serif",
  script: "Script",
  display: "Display",
  handwritten: "Handwritten",
  monospace: "Monospace",
};
