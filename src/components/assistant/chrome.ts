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

export const DESKTOP_STAGE =
  "/img/ai-platform/cover-graphic.png";
export const MOBILE_STAGE =
  "/img/ai-platform/cover-graphic.png";
