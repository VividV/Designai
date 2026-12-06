/** Static product configuration shared by marketing and app surfaces. */
export const siteConfig = {
  name: "DesignTutor AI",
  shortName: "DesignTutor",
  tagline: "Learn to design. One step at a time.",
  description:
    "Upload a design you admire and get a beginner-friendly, step-by-step Adobe Illustrator tutorial — with the right tools, shortcuts, visual demonstrations and an AI tutor beside you.",
  supportedSoftware: ["Adobe Illustrator"] as const,
  maxUploadBytes: 15 * 1024 * 1024,
  acceptedUploadTypes: {
    "image/jpeg": [".jpg", ".jpeg"],
    "image/png": [".png"],
    "image/webp": [".webp"],
    "image/svg+xml": [".svg"],
    "application/pdf": [".pdf"],
  },
} as const;

export const routes = {
  home: "/",
  login: "/login",
  register: "/register",
  dashboard: "/dashboard",
} as const;
