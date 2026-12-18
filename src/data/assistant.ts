/**
 * Case-study content for /work/ai-interface.
 *
 * Single source of truth for copy so the section components stay presentational.
 */

export const caseMeta = {
  eyebrow: 'case study / ai interface',
  headline:
    'Designing AI interactions that feel clear, responsive, and intuitive.',
  standfirst:
    'This is an AI interface built into the software property teams already live in. Its hardest design problems are not visual — they are temporal. A person asks a question, and then has to trust a system that pauses, plans, calls tools, and changes its mind in public.',
  role: 'Design engineer — interaction design co-owned, frontend implementation mine',
  team: 'Product designer, full-stack engineer, agent/platform team',
  stack: ['React', 'TypeScript', 'Tailwind', 'Vercel'],
} as const;

export type ArchitectureNote = {
  id: string;
  title: string;
  body: string;
  code?: {
    lang: string;
    file: string;
    /** Present only when the snippet is contiguous and verbatim. */
    startLine?: number;
    /** Shown instead of a line range for an abridged snippet. */
    note?: string;
    source: string;
  };
  takeaway?: string;
};

export const architecture: ArchitectureNote[] = [
  {
    id: 'block-model',
    title: 'Model the response, not the markup',
    body:
      'The assistant answers in several shapes — prose, checklists, tables, drafted messages, action chips. Rather than a component per shape, a response is a discriminated union with one exhaustive renderer: a new answer type is a data change, and a missing case is a build error rather than a blank space in production.',
    code: {
      lang: 'ts',
      file: 'src/components/assistant/types.ts',
      startLine: 12,
      source: `export type MessageBlock =
  | { type: "text"; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "table"; columns: string[]; rows: string[][] }
  | { type: "draft"; text: string }
  | { type: "actions"; items: string[] };`,
    },
  },
  {
    id: 'layer',
    title: 'One primitive layer, two chromes',
    body:
      'Everything shared lives in `src/components/assistant/` — the renderer, the composer, the menus, the fixtures. The in-product app and the marketing carousel compose the same parts and share no layout at all, so a restyle is a chrome change rather than a fork of the conversation logic.',
  },
  {
    id: 'theming',
    title: 'Re-theming by token, not by rewrite',
    body:
      'Tailwind v4 compiles every colour utility to `var(--color-*)`. Rebinding seven variables on a single wrapper re-themes the entire subtree, so components originally written against the portfolio palette adopt the product’s without being touched.',
    code: {
      lang: 'css',
      file: 'src/index.css',
      note: 'theme scope',
      source: `.theme-assistant {
  --color-ink: #0e0d0c;
  --color-muted: #7a7977;
  --color-line: #dddcda;
  --color-accent: #6b4fff;
}`,
    },
  },
];

/** The prototype's assumptions, each answered by a tile in section 03. */
export const happyPathLedger = [
  {
    assumes: 'The request succeeds',
    handles:
      'Each failure gets its own copy and retry policy, and the question is never lost.',
  },
  {
    assumes: 'The answer comes back quickly',
    handles:
      'Feedback escalates with elapsed time, and the wait can always be stopped.',
  },
  {
    assumes: 'The prompt is valid',
    handles:
      'Client rules catch what they can. Server rejections land on the same field.',
  },
  {
    assumes: 'The result fits on screen',
    handles:
      'Server pages and search, with superseded requests aborted and rows held steady.',
  },
  {
    assumes: 'The thread is short',
    handles:
      'History loads upward without moving what you are reading.',
  },
  {
    assumes: 'The response matches the type',
    handles:
      'Types vanish at runtime, so the payload is validated at the boundary.',
  },
  {
    assumes: 'Text is as long as the mock',
    handles:
      'Clamp, wrap or truncate per surface, with the full value still reachable.',
  },
] as const;

/** Where each piece of state lives, and why there and no wider. */
export const stateHomes = [
  {
    state: 'The draft being typed',
    home: 'Component',
    why: 'Nothing else reads it until it is sent.',
  },
  {
    state: 'Whether a menu is open',
    home: 'Component',
    why: 'It should disappear with the component.',
  },
  {
    state: '“Ready to send”, character counts',
    home: 'Derived in render',
    why: 'Storing them makes a second source of truth to keep in step.',
  },
  {
    state: 'Scope, agent mode, unread count',
    home: 'App store',
    why: 'The header, sidebar, thread and composer all read them.',
  },
  {
    state: 'Today’s tours, prospects, threads',
    home: 'Server cache',
    why: 'The server owns them. The client holds a copy that knows its age.',
  },
] as const;

export const sections = [
  { id: 'experience', number: '01', title: 'The product experience' },
  { id: 'interaction', number: '02', title: 'Components & interactions' },
  { id: 'production', number: '03', title: 'Out of the happy path' },
  { id: 'sharing', number: '04', title: 'Sharing data' },
  { id: 'engineering', number: '05', title: 'Engineering & architecture' },
] as const;

export type SectionId = (typeof sections)[number]['id'];
