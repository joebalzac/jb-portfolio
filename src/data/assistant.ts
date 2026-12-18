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
] as const;

export type SectionId = (typeof sections)[number]['id'];
