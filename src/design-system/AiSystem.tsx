import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AgentMenu } from '../components/assistant/AgentMenu';
import { APP_ICON_NAMES, AppIcon, AssistantMark, StarsIcon } from '../components/assistant/AppIcon';
import { AssistantBlocks } from '../components/assistant/AssistantBlocks';
import { AttachMenu } from '../components/assistant/AttachMenu';
import { NAV, STAGE_GRADIENT } from '../components/assistant/chrome';
import { Composer } from '../components/assistant/Composer';
import { CopyButton } from '../components/assistant/CopyButton';
import { Dropdown } from '../components/assistant/Dropdown';
import { SCOPES } from '../components/assistant/options';
import { SuggestionCard } from '../components/assistant/SuggestionCard';
import { ActionGlyph, ThinkingStatus } from '../components/assistant/ThinkingStatus';
import { UiIcon } from '../components/assistant/UiIcon';
import { AppButton, Notice, Planning, UserBubble } from '../case-study/production/shared';
import { Button, Surface, Text, cx } from '../ds';
import {
  AI_COLOR_GROUPS,
  AI_MOTION,
  AI_RADII,
  AI_SHADOWS,
  AI_SPACING,
  AI_TYPE,
} from './aiTokens';
import { Section } from './layout';

/** Reads a token's live value, so the page can't drift from the CSS. */
function useTokenValue(variable: string) {
  const [value, setValue] = useState('');
  useEffect(() => {
    setValue(getComputedStyle(document.documentElement).getPropertyValue(variable).trim());
  }, [variable]);
  return value;
}

function Swatch({ name, swatch, use }: { name: string; swatch: string; use: string }) {
  const value = useTokenValue(`--color-${name}`);
  return (
    <li className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden
        className={cx('size-9 shrink-0 rounded-field border border-line', swatch)}
      />
      <span className="min-w-0 flex-1">
        <code className="block font-mono text-xs text-ink">{name}</code>
        <Text variant="detail" class="mt-0.5">
          {use} · <code className="font-mono text-faint">{value}</code>
        </Text>
      </span>
    </li>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <code className="font-mono text-xs text-muted">{children}</code>;
}

/** A white app surface to show product components on, as they ship. */
function AppStage({ class: className, children }: { class?: string; children: ReactNode }) {
  return (
    <div className={cx('min-w-0 rounded-surface border border-app-line bg-app-bg p-4', className)}>
      {children}
    </div>
  );
}

/* --------------------------------------------------------------- colours */

export function AiColors() {
  return (
    <Section
      id="ai-colors"
      number="02"
      title="AI interface · colour"
      lede="Twenty-four colours in two families: cool greys for the app window, warm neutrals for the conversation inside it. Purple carries everything the AI does."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {AI_COLOR_GROUPS.map((group) => (
          <Surface key={group.title} tone="sunken" pad="lg">
            <Text variant="eyebrow">{group.title}</Text>
            <Text variant="detail" class="mt-2">
              {group.note}
            </Text>
            <ul className="mt-5 flex flex-col gap-3.5">
              {group.tokens.map((token) => (
                <Swatch key={token.name} {...token} />
              ))}
            </ul>
          </Surface>
        ))}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {[
          { label: 'bg-assistant-gradient', use: 'Selected item in the nav rail', class: 'bg-assistant-gradient' },
          { label: 'bg-planning', use: 'The “Planning next moves” shimmer', class: 'bg-planning motion-safe:animate-planning-shimmer' },
          { label: 'STAGE_GRADIENT', use: 'Marketing stage behind the window', style: { backgroundImage: STAGE_GRADIENT } },
        ].map((gradient) => (
          <Surface key={gradient.label} tone="sunken" pad="md">
            <div className={cx('h-24 rounded-field', gradient.class)} style={gradient.style} />
            <code className="mt-3 block font-mono text-xs text-ink">{gradient.label}</code>
            <Text variant="detail" class="mt-0.5">
              {gradient.use}
            </Text>
          </Surface>
        ))}
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------ primitives */

function MotionDemo({ token, kind, run }: { token: string; kind: string; run: number }) {
  if (token === 'animate-planning-shimmer')
    return (
      <span className="bg-planning bg-clip-text text-sm text-transparent motion-safe:animate-planning-shimmer">
        Planning next moves
      </span>
    );
  if (token === 'animate-working-pulse')
    return (
      <span className="text-product-accent motion-safe:animate-working-pulse">
        <svg viewBox="0 0 21 21" className="size-5" aria-hidden>
          <path d="M10.5 1.8 11.9 8.1 18.2 10.5 11.9 12.9 10.5 19.2 9.1 12.9 2.8 10.5 9.1 8.1 10.5 1.8Z" fill="currentColor" />
        </svg>
      </span>
    );
  if (token === 'animate-caret-blink')
    return (
      <span className="text-sm text-app-ink">
        Type here
        <span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 bg-app-ink motion-safe:animate-caret-blink" />
      </span>
    );
  return (
    <span
      key={run}
      className={cx(
        'inline-block rounded-field bg-app-purple-0 px-3 py-1.5 text-product-chip text-product-accent',
        kind === 'enter' && token,
      )}
    >
      {token === 'animate-message-enter' ? 'New message' : token === 'animate-chip-in' ? 'Mark as shown' : 'Menu'}
    </span>
  );
}

export function AiPrimitives() {
  const [run, setRun] = useState(0);
  return (
    <Section
      id="ai-primitives"
      number="03"
      title="AI interface · type and primitives"
      lede="The scale under every screen: six type sizes, five radii, four shadows, six spaces and one easing curve."
    >
      <Surface pad="lg">
        <Text variant="title">Type</Text>
        <Text variant="detail" class="mt-1 mb-2">
          Geist throughout. Product text sits at weight 450 with −0.02em tracking, so 14px answers stay
          crisp on a white window.
        </Text>
        {AI_TYPE.map((type) => (
          <div
            key={type.token}
            className="grid gap-2 border-t border-line py-4 sm:grid-cols-[16rem_1fr] sm:items-baseline sm:gap-6"
          >
            <span>
              <Label>{type.token}</Label>
              <Text variant="detail" class="mt-0.5">
                {type.size} · {type.use}
              </Text>
            </span>
            <span className={cx('min-w-0 truncate', type.className)}>{type.sample}</span>
          </div>
        ))}
      </Surface>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Surface pad="lg">
          <Text variant="title">Radius</Text>
          <div className="mt-5 grid grid-cols-5 gap-3">
            {AI_RADII.map((radius) => (
              <div key={radius.token} className="min-w-0">
                <div
                  className="aspect-square border border-app-purple-5/40 bg-app-purple-0"
                  style={{ borderRadius: radius.value }}
                />
                <Label>{radius.value}</Label>
                <Text variant="detail" class="mt-0.5">
                  {radius.use}
                </Text>
              </div>
            ))}
          </div>
        </Surface>

        <Surface pad="lg">
          <Text variant="title">Shadow</Text>
          <div className="mt-5 grid grid-cols-2 gap-4 rounded-field bg-card p-4">
            {AI_SHADOWS.map((shadow) => (
              <div
                key={shadow.token}
                className={cx('rounded-field bg-app-bg p-3', shadow.className)}
              >
                <Label>{shadow.token}</Label>
                <Text variant="detail" class="mt-0.5">
                  {shadow.use}
                </Text>
              </div>
            ))}
          </div>
        </Surface>

        <Surface pad="lg">
          <Text variant="title">Spacing</Text>
          <ul className="mt-5 flex flex-col gap-2.5">
            {AI_SPACING.map((space) => (
              <SpaceRow key={space.token} {...space} />
            ))}
          </ul>
        </Surface>

        <Surface pad="lg">
          <div className="flex items-center justify-between gap-3">
            <Text variant="title">Motion</Text>
            <Button size="sm" onClick={() => setRun((count) => count + 1)}>
              replay
            </Button>
          </div>
          <Text variant="detail" class="mt-1">
            One curve, <code className="font-mono">ease-product</code>, for everything that moves. Every
            animation stops for reduced motion.
          </Text>
          <ul className="mt-4 flex flex-col">
            {AI_MOTION.map((motion) => (
              <li
                key={motion.token}
                className="grid min-h-12 grid-cols-[1fr_auto] items-center gap-3 border-t border-line py-2"
              >
                <span className="min-w-0">
                  <Label>{motion.token}</Label>
                  <Text variant="detail" class="mt-0.5">
                    {motion.value} · {motion.use}
                  </Text>
                </span>
                <MotionDemo token={motion.token} kind={motion.kind} run={run} />
              </li>
            ))}
          </ul>
        </Surface>
      </div>
    </Section>
  );
}

function SpaceRow({ token, bar, use }: { token: string; bar: string; use: string }) {
  const value = useTokenValue(`--spacing-${token}`);
  const px = value.endsWith('rem') ? `${parseFloat(value) * 16}px` : value;
  return (
    <li className="grid grid-cols-[7rem_1fr] items-center gap-3">
      <span>
        <Label>{token}</Label>
        <span className="ml-2 font-mono text-xs text-faint">{px}</span>
      </span>
      <span className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className={cx('h-3 shrink-0 rounded-sm bg-app-purple-5/70', bar)}
        />
        <Text variant="detail" class="truncate">
          {use}
        </Text>
      </span>
    </li>
  );
}

/* ----------------------------------------------------------------- icons */

/** Window chrome icons that aren't in the nav list. */
const CHROME_ICONS = [
  'menu',
  'new-chat',
  'expand',
  'close',
  'chevron',
  'chevron-double-right',
  'attach',
  'microphone',
  'document',
  'context',
  'send',
  'question',
  'headset',
] as const;

function IconTile({ name, children }: { name: string; children: ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col items-center gap-2 rounded-field border border-app-line bg-app-bg px-1 py-3 text-app-ink transition-colors hover:border-app-purple-5/50 hover:text-app-purple-5">
      <span className="grid size-6 place-items-center">{children}</span>
      <span className="w-full truncate text-center font-mono text-xs text-muted">{name}</span>
    </li>
  );
}

export function AiIcons() {
  return (
    <Section
      id="ai-icons"
      number="04"
      title="AI interface · icons"
      lede="Every icon in the product, at the size it ships. Line icons are drawn with currentColor, so one text class recolours them for any state."
    >
      <Surface pad="lg">
        <Text variant="title">App icons</Text>
        <Text variant="detail" class="mt-1">
          <code className="font-mono">{'<AppIcon name="…" />'}</code> · 24px grid, 1.7 stroke.
          Hover one to see it take the purple.
        </Text>
        <ul className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8">
          {APP_ICON_NAMES.map((name) => (
            <IconTile key={name} name={name}>
              <AppIcon name={name} />
            </IconTile>
          ))}
        </ul>
      </Surface>

      <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Surface pad="lg">
          <Text variant="title">Navigation rail and window</Text>
          <Text variant="detail" class="mt-1">
            The marketing window&apos;s icons, on the dark rail and light header they ship on. The selected item sits on{' '}
            <code className="font-mono">bg-assistant-gradient</code>.
          </Text>
          <ul className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {NAV.map((item) => (
              <li
                key={item.label}
                className="flex min-w-0 flex-col items-center gap-2 rounded-field bg-product px-1 py-3"
              >
                <span
                  className={cx(
                    'grid size-7 place-items-center rounded-field',
                    'active' in item && item.active && 'bg-assistant-gradient',
                  )}
                >
                  <UiIcon src={item.src} className={item.size} />
                </span>
                <span className="w-full truncate text-center font-mono text-xs text-faint">
                  {item.label}
                </span>
              </li>
            ))}
            {CHROME_ICONS.map((name) => (
              <li
                key={name}
                className="flex min-w-0 flex-col items-center gap-2 rounded-field border border-product-line bg-product-bg px-1 py-3"
              >
                <span className="grid size-7 place-items-center">
                  <UiIcon src={`/assistant-ui/${name}.svg`} className="size-3.5" />
                </span>
                <span className="w-full truncate text-center font-mono text-xs text-muted">{name}</span>
              </li>
            ))}
          </ul>
        </Surface>

        <Surface pad="lg">
          <Text variant="title">Marks and glyphs</Text>
          <Text variant="detail" class="mt-1">
            Brand marks, the suggestion star, and the step glyphs from the thinking panel.
          </Text>
          <ul className="mt-5 grid grid-cols-3 gap-2">
            <IconTile name="mark">
              <AssistantMark className="size-5 text-product-accent" />
            </IconTile>
            <IconTile name="stars">
              <StarsIcon className="size-5 text-app-purple-5" />
            </IconTile>
            <IconTile name="working">
              <svg viewBox="0 0 21 21" className="size-5 text-product-accent" aria-hidden>
                <path d="M10.5 1.8 11.9 8.1 18.2 10.5 11.9 12.9 10.5 19.2 9.1 12.9 2.8 10.5 9.1 8.1 10.5 1.8Z" fill="currentColor" />
              </svg>
            </IconTile>
            {(['conversation', 'data', 'action'] as const).map((type) => (
              <IconTile key={type} name={type}>
                <span className="grid size-5.25 place-items-center rounded-product-mark border border-product-line bg-product-soft text-product-label">
                  <ActionGlyph type={type} />
                </span>
              </IconTile>
            ))}
          </ul>
        </Surface>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------ components */

function LiveThinking() {
  const [elapsed, setElapsed] = useState(0);
  const start = useRef(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => {
      const ms = (Date.now() - start.current) % 10000;
      setElapsed(ms / 1000);
    }, 100);
    return () => window.clearInterval(timer);
  }, []);
  return <ThinkingStatus elapsedSeconds={elapsed} />;
}

function Card({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <Surface pad="lg" class="flex min-w-0 flex-col">
      <Text variant="title">{title}</Text>
      <Text variant="detail" class="mt-1 mb-4">
        {note}
      </Text>
      {children}
    </Surface>
  );
}

export function AiComponents() {
  const [draft, setDraft] = useState('');
  const [scope, setScope] = useState(SCOPES[0].value);
  const [mode, setMode] = useState('full');
  const [model, setModel] = useState('sol-high');
  const [picked, setPicked] = useState('Nothing picked yet.');

  return (
    <Section
      id="ai-components"
      number="05"
      title="AI interface · components"
      lede="The real components, imported from the product folder and running here. Nothing on this page is a screenshot or a copy."
    >
      <Card
        title="Composer"
        note="Grows with the text up to a limit, then scrolls. Enter sends, Shift+Enter adds a line, Escape clears."
      >
        <Composer
          value={draft}
          onChange={setDraft}
          onSubmit={() => setDraft('')}
          scope={scope}
          onScopeChange={setScope}
          mode={mode}
          onModeChange={setMode}
        />
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Messages" note="A user bubble, then an answer built from typed blocks.">
          <AppStage class="flex flex-col gap-3">
            <UserBubble>Who haven’t I marked shown from today’s tours?</UserBubble>
            <AssistantBlocks
              blocks={[
                { type: 'text', text: 'Two tours still need marking:' },
                { type: 'list', items: ['Annabel Donovan, 9:30', 'Priya Okafor, 11:00'] },
                { type: 'actions', items: ['Mark both shown', 'Open tours'] },
              ]}
            />
            <div className="flex">
              <CopyButton text="Two tours still need marking: Annabel Donovan, 9:30. Priya Okafor, 11:00." />
            </div>
          </AppStage>
        </Card>

        <Card title="Thinking states" note="Planning first, then working with a live clock and named steps.">
          <AppStage class="flex flex-col gap-3">
            <Planning />
            <LiveThinking />
          </AppStage>
        </Card>

        <Card title="Answer blocks" note="Tables scroll inside their own box. Drafts get a purple rule.">
          <AppStage class="flex flex-col gap-3">
            <AssistantBlocks
              blocks={[
                {
                  type: 'table',
                  columns: ['Property', 'Renewed', 'Rate'],
                  rows: [
                    ['Caladan Lofts', '31 of 36', '86%'],
                    ['Harbor Row', '33 of 45', '73%'],
                  ],
                },
                {
                  type: 'draft',
                  text: 'Hi Annabel, thanks for touring the studio! Happy to send a quote whenever you’re ready.',
                },
              ]}
            />
          </AppStage>
        </Card>

        <Card title="Suggestion card" note="Reflows to its column with a container query, not the window width.">
          <SuggestionCard
            title="Leasing Agent"
            description="I was in tours all day. Who haven’t I marked shown?"
            onClick={() => setPicked('Picked “Leasing Agent”.')}
          />
          <p aria-live="polite" className="mt-3 font-mono text-xs text-muted">
            {picked}
          </p>
        </Card>

        <Card title="Menus" note="Keyboard-first listboxes: arrows move, Enter picks, Escape closes.">
          <AppStage class="flex flex-wrap items-center gap-3">
            <AttachMenu onAdd={(label) => setPicked(`Attached “${label}”.`)} />
            <Dropdown label="Scope" value={scope} options={SCOPES} onChange={setScope} />
            <AgentMenu mode={mode} onModeChange={setMode} model={model} onModelChange={setModel} />
          </AppStage>
        </Card>

        <Card title="Buttons and notices" note="Product buttons are pills. Notices pair an icon with plain words.">
          <AppStage class="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <AppButton primary onClick={() => setPicked('Pressed “Try again”.')}>
                Try again
              </AppButton>
              <AppButton onClick={() => setPicked('Pressed “Stop”.')}>Stop</AppButton>
              <span className="rounded-control border border-app-line bg-app-bg px-3 py-1.5 text-product-chip text-app-ink">
                <span className="text-app-faint">continue →</span> Draft the follow-up
              </span>
            </div>
            <Notice title="Still working.">This is taking longer than usual.</Notice>
            <Notice tone="alert" title="That didn’t send.">
              Your message is still here.
            </Notice>
          </AppStage>
        </Card>
      </div>
    </Section>
  );
}
