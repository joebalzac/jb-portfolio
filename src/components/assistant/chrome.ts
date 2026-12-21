/**
 * Extracted from the assistant conversation surface so the interactive demos
 * reuse the real implementation instead of a lookalike copy.
 */

export const NAV = [
  { src: "/assistant-ui/search.svg", label: "Search", size: "size-3.5" },
  { src: "/assistant-ui/atlas.svg", label: "AI Interface", size: "size-3.5", active: true },
  { src: "/assistant-ui/smart-home.svg", label: "Home", size: "size-3.5" },
  { src: "/assistant-ui/square-check.svg", label: "Tasks", size: "size-3.5" },
  { src: "/assistant-ui/user-square.svg", label: "Contacts", size: "size-3.5" },
  { src: "/assistant-ui/signature.svg", label: "Leases", size: "size-3.5" },
  { src: "/assistant-ui/calendar.svg", label: "Calendar", size: "size-3.5" },
  { src: "/assistant-ui/chart-bar.svg", label: "Reports", size: "size-3.5" },
  { src: "/assistant-ui/building.svg", label: "Communities", size: "size-3.5" },
  { src: "/assistant-ui/brain.svg", label: "Knowledge", size: "size-3.5" },
  { src: "/assistant-ui/user-cog.svg", label: "Users", size: "size-3.5" },
  { src: "/assistant-ui/hammer.svg", label: "Maintenance", size: "size-3.5" },
  { src: "/assistant-ui/refresh.svg", label: "Sync", size: "size-3.5" },
  { src: "/assistant-ui/phone.svg", label: "Phone", size: "size-3.5" },
  { src: "/assistant-ui/ladder.svg", label: "Onboarding", size: "size-3.5" },
  { src: "/assistant-ui/mood-smile.svg", label: "Sentiment", size: "size-3.5" },
  { src: "/assistant-ui/file-search.svg", label: "File search", size: "size-3.5" },
  { src: "/assistant-ui/bell.svg", label: "Notifications", size: "size-3.5" },
] as const;

/** The marketing stage: a soft periwinkle glow with lighter edges. */
export const STAGE_GRADIENT = [
  "radial-gradient(40% 34% at 50% 96%, rgb(196 178 250 / 0.85), transparent 72%)",
  "radial-gradient(40% 52% at 76% 44%, rgb(170 168 250 / 0.8), transparent 78%)",
  "radial-gradient(40% 52% at 24% 46%, rgb(160 186 255 / 0.85), transparent 78%)",
  "radial-gradient(72% 66% at 50% 52%, #a3b3fd 0%, rgb(163 179 253 / 0.65) 50%, transparent 85%)",
  "linear-gradient(160deg, #d6e3ff 0%, #c0d0fe 50%, #d0d8fe 100%)",
].join(", ");
