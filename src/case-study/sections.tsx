import { useState } from 'react';
import { AssistantApp } from '../components/assistant/AssistantApp';
import { AssistantUI } from '../components/projects/AssistantUI';
import { caseMeta } from '../data/assistant';
import { ComponentGallery } from './ComponentGallery';
import { useDemoReset } from './presentationContext';
import { Button, ButtonLink, Chip, Text, text } from '../ds';
import { CaseSection, Eyebrow, Reveal, SHELL } from './primitives';
import { ProductionGallery } from './production/ProductionGallery';
import { Handoff } from './sharing/Handoff';
import { SharingGallery } from './sharing/SharingGallery';

/* ------------------------------------------------------------------ hero */

export function CaseHero() {
  return (
    <header className="px-6 pt-24 pb-6 sm:px-8 sm:pt-32">
      <div className={SHELL}>
        <Reveal>
          <Eyebrow>{caseMeta.eyebrow}</Eyebrow>
        </Reveal>
        <Reveal delay={60}>
          <h1 className="mt-6 max-w-[22ch] text-[2.1rem] leading-[1.08] font-semibold tracking-[-0.03em] text-ink sm:text-5xl md:text-[3.75rem]">
            {caseMeta.headline}
          </h1>
        </Reveal>
        <Reveal delay={120}>
          <p className="mt-8 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            {caseMeta.standfirst}
          </p>
        </Reveal>
        <Reveal delay={150}>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <ButtonLink href="#experience" tone="solid" size="lg" class="group">
              Try the interface
              <span
                aria-hidden
                className="transition-transform duration-300 ease-product group-hover:translate-x-0.5 motion-reduce:transition-none"
              >
                →
              </span>
            </ButtonLink>
          </div>
        </Reveal>
        <Reveal delay={180}>
          <dl className="mt-14 grid grid-cols-1 gap-x-8 gap-y-6 border-t border-line pt-7 sm:grid-cols-2">
            <div>
              <dt className={text({ variant: "eyebrow" })}>
                role
              </dt>
              <dd className="mt-2 text-sm leading-relaxed text-ink">
                {caseMeta.role}
              </dd>
            </div>
            <div>
              <dt className={text({ variant: "eyebrow" })}>
                team
              </dt>
              <dd className="mt-2 text-sm leading-relaxed text-ink">
                {caseMeta.team}
              </dd>
            </div>
            <div>
              <dt className={text({ variant: "eyebrow" })}>
                stack
              </dt>
              <dd className="mt-2 flex flex-wrap gap-1.5">
                {caseMeta.stack.map((tech) => (
                  <Chip key={tech}>{tech}</Chip>
                ))}
              </dd>
            </div>
            <div>
              <dt className={text({ variant: "eyebrow" })}>
                timeline
              </dt>
              <dd className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent/60" />
                to verify
              </dd>
            </div>
          </dl>
        </Reveal>
      </div>
    </header>
  );
}

/* ---------------------------------------------------- 01 the product experience */

export function ProductExperience() {
  const resetToken = useDemoReset();
  const [autoplay, setAutoplay] = useState(true);
  const [localReset, setLocalReset] = useState(0);

  /* Presentation reset and the section's own restart both remount the player,
     which is the only reliable way to return a timer-driven demo to frame one. */
  const demoKey = `${resetToken}-${localReset}`;

  return (
    <CaseSection id="experience" number="01" title="The product experience">
      <Reveal>
        <AssistantApp key={demoKey} />
      </Reveal>

      {/* Minimal disclosure, kept so nothing here reads as a live integration. */}
      <p className={`${SHELL} mt-3 text-xs text-faint`}>
        Illustrative demo — scripted fixtures, no live service or customer data.
      </p>

      <div className={`${SHELL} mt-20`}>
        <Reveal>
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-7">
            <Text variant="eyebrow" class="mr-auto">
              the same components, marketing chrome
            </Text>
            <Button
              onClick={() => setAutoplay((value) => !value)}
              aria-pressed={!autoplay}
            >
              {autoplay ? 'pause' : 'play'}
            </Button>
            <Button onClick={() => setLocalReset((value) => value + 1)}>
              restart
            </Button>
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-8">
        <AssistantUI key={demoKey} autoplay={autoplay} />
      </Reveal>
    </CaseSection>
  );
}

/* ------------------------------------------------ 02 components & interactions */

export function InteractionDesign() {
  return (
    <CaseSection id="interaction" number="02" title="Components & interactions">
      <Reveal>
        <h3 className="max-w-2xl text-xl leading-snug font-medium tracking-tight text-ink sm:text-2xl">
          The pieces on their own. Every tile is the real component, running.
        </h3>
        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Each one is importable from{' '}
          <code className="font-mono text-[13px] text-ink">
            src/components/assistant/
          </code>
          . The app in section 01 is these parts composed — nothing in it is
          bespoke.
        </p>
      </Reveal>

      <Reveal delay={60} className="mt-12">
        <ComponentGallery />
      </Reveal>
    </CaseSection>
  );
}

/* ------------------------------------------------ 03 out of the happy path */

export function Production() {
  return (
    <CaseSection id="production" number="03" title="Out of the happy path">
      <Reveal>
        <h3 className="max-w-2xl text-xl leading-snug font-medium tracking-tight text-ink sm:text-2xl">
          A prototype shows the answer. Production has to handle everything
          else.
        </h3>
        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Sections 01 and 02 run on fixtures that always arrive, on time and in
          shape. These tiles take that away. Each one runs against a simulated
          API in the browser: the requests, aborts, retries and validation are
          real code, and the failures are injected so you can trigger them.
        </p>
      </Reveal>

      <Reveal delay={60} className="mt-12">
        <ProductionGallery />
      </Reveal>
    </CaseSection>
  );
}

/* ---------------------------------------------------------- 04 sharing data */

export function Sharing() {
  return (
    <CaseSection id="sharing" number="04" title="Sharing data">
      <Reveal>
        <h3 className="max-w-2xl text-balance text-xl leading-snug font-medium tracking-tight text-ink sm:text-2xl">
          Engineering keeps the data in sync. We design what people see.
        </h3>
        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Both teams meet at one shared hook. Screens ask it for data and never need to
          know where that data comes from. Engineering can change how syncing
          works without touching the design, and we can change the design without
          touching the syncing.
        </p>
      </Reveal>

      <Reveal delay={60} className="mt-12">
        <Handoff />
      </Reveal>

      <Reveal delay={60} className="mt-4">
        <SharingGallery />
      </Reveal>
    </CaseSection>
  );
}
