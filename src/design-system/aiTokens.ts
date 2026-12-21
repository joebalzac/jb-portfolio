/**
 * The AI interface's tokens, grouped the way a designer looks for them.
 * Swatches and values render from the live CSS variables, so this list can
 * name a token but can't misstate its value.
 */
export const AI_COLOR_GROUPS = [
  {
    title: 'Window',
    note: 'The app around the conversation: sidebar, header, cards.',
    tokens: [
      { name: 'app-bg', swatch: 'bg-app-bg', use: 'Window and card background' },
      { name: 'app-hover', swatch: 'bg-app-hover', use: 'Row hover' },
      { name: 'app-selected', swatch: 'bg-app-selected', use: 'Selected row, user message bubble' },
      { name: 'app-line', swatch: 'bg-app-line', use: 'Window borders and dividers' },
    ],
  },
  {
    title: 'Window text',
    note: 'Three steps, so hierarchy never needs a fourth grey.',
    tokens: [
      { name: 'app-ink', swatch: 'bg-app-ink', use: 'Titles and body' },
      { name: 'app-muted', swatch: 'bg-app-muted', use: 'Secondary text, metadata' },
      { name: 'app-faint', swatch: 'bg-app-faint', use: 'Placeholders, disabled' },
    ],
  },
  {
    title: 'Purple',
    note: 'The brand. Used for focus, selection and anything the AI does.',
    tokens: [
      { name: 'app-purple-0', swatch: 'bg-app-purple-0', use: 'Tints: icon wells, highlights' },
      { name: 'product-ring', swatch: 'bg-product-ring', use: 'Focus ring, composer border' },
      { name: 'app-purple-5', swatch: 'bg-app-purple-5', use: 'Icons, links, focus outlines' },
      { name: 'product-accent', swatch: 'bg-product-accent', use: 'Working star, checks, unread' },
    ],
  },
  {
    title: 'Conversation',
    note: 'Warmer neutrals inside the chat, so answers read like paper.',
    tokens: [
      { name: 'product-bg', swatch: 'bg-product-bg', use: 'Chat background' },
      { name: 'product-soft', swatch: 'bg-product-soft', use: 'Table headers, drafts, glyph wells' },
      { name: 'product-hover', swatch: 'bg-product-hover', use: 'Hover inside the chat' },
      { name: 'product-line', swatch: 'bg-product-line', use: 'Table and block borders' },
    ],
  },
  {
    title: 'Conversation text',
    note: 'Near-black for answers, warm greys for status.',
    tokens: [
      { name: 'product', swatch: 'bg-product', use: 'Answer text' },
      { name: 'product-label', swatch: 'bg-product-label', use: 'Table headers, glyphs' },
      { name: 'product-pill', swatch: 'bg-product-pill', use: 'Dark pills' },
      { name: 'product-muted', swatch: 'bg-product-muted', use: 'Thinking status, steps' },
      { name: 'product-faint', swatch: 'bg-product-faint', use: 'Quiet hints' },
    ],
  },
  {
    title: 'Status',
    note: 'Only two, and never used for decoration.',
    tokens: [
      { name: 'product-alert', swatch: 'bg-product-alert', use: 'Errors and invalid values' },
      { name: 'product-online', swatch: 'bg-product-online', use: 'Online presence' },
    ],
  },
] as const;

export const AI_TYPE = [
  { token: 'text-product-title', size: '22px', use: 'Welcome heading', sample: 'Welcome back, Joseph', className: 'text-product-title leading-product-title tracking-product-title font-semibold text-app-ink' },
  { token: 'text-app-title', size: '17px', use: 'Section heading', sample: 'Things AI can help with', className: 'text-app-title font-semibold tracking-app-title text-app-ink' },
  { token: 'text-app-body', size: '15px', use: 'Messages and cards', sample: 'Who haven’t I marked shown from today’s tours?', className: 'text-app-body text-app-ink' },
  { token: 'text-sm · leading-product', size: '14px / 1.4', use: 'Answers', sample: 'One tour needs marking: Annabel Donovan’s tour on July 1.', className: 'text-sm leading-product tracking-product text-product' },
  { token: 'text-product-chip', size: '13px', use: 'Buttons and chips', sample: 'Mark as shown', className: 'text-product-chip leading-product-title tracking-product text-product' },
  { token: 'text-xs · leading-product-table', size: '12px / 1.3', use: 'Tables', sample: 'Driver · Move-outs · Annualized rent', className: 'text-xs leading-product-table tracking-product text-product-label' },
] as const;

export const AI_RADII = [
  { token: 'rounded-product-mark', value: '3.5px', use: 'Glyph wells' },
  { token: 'rounded-field', value: '8px', use: 'Fields, rows, menus' },
  { token: 'rounded-product', value: '10px', use: 'Stage on phones' },
  { token: 'rounded-surface', value: '12px', use: 'Cards and window' },
  { token: 'rounded-control', value: '999px', use: 'Buttons and chips' },
] as const;

export const AI_SHADOWS = [
  { token: 'shadow-product', className: 'shadow-product', use: 'Chips and small controls' },
  { token: 'shadow-composer', className: 'shadow-composer', use: 'The message box' },
  { token: 'shadow-raised', className: 'shadow-raised', use: 'The window, cards on hover' },
  { token: 'shadow-overlay', className: 'shadow-overlay', use: 'Menus and popovers' },
] as const;

export const AI_SPACING = [
  { token: 'mark', bar: 'w-mark', use: 'Inside glyphs' },
  { token: 'shift', bar: 'w-shift', use: 'Icon nudges' },
  { token: 'tight', bar: 'w-tight', use: 'Between related items' },
  { token: 'stack', bar: 'w-stack', use: 'Between blocks' },
  { token: 'group', bar: 'w-group', use: 'Between groups' },
  { token: 'section', bar: 'w-section', use: 'Between sections' },
] as const;

export const AI_MOTION = [
  { token: 'animate-message-enter', value: '420ms', use: 'A new message rises in', kind: 'enter' },
  { token: 'animate-chip-in', value: '260ms', use: 'Buttons after an answer', kind: 'enter' },
  { token: 'animate-menu-in', value: '160ms', use: 'Menus open', kind: 'enter' },
  { token: 'animate-planning-shimmer', value: '1.8s loop', use: '“Planning next moves”', kind: 'loop' },
  { token: 'animate-working-pulse', value: '1.2s loop', use: 'The working star', kind: 'loop' },
  { token: 'animate-caret-blink', value: '1.1s loop', use: 'The typing caret', kind: 'loop' },
] as const;
