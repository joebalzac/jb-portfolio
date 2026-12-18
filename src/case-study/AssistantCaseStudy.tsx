import { useEffect } from 'react';
import { Footer } from '../components/Footer';
import { sections } from '../data/assistant';
import { Button, Link, SkipLink } from '../ds';
import { isPlainClick } from '../lib/useRoute';
import { PresentationBar } from './PresentationBar';
import { PresentationProvider } from './presentation';
import { usePresentation } from './presentationContext';
import {
  CaseHero,
  Engineering,
  InteractionDesign,
  Introduction,
  ProductExperience,
  Production,
  Sharing,
} from './sections';

/** Case-study header: route back to the portfolio, enter presentation mode. */
function CaseNav({ onNavigate }: { onNavigate: (to: string) => void }) {
  const { active, toggle, index } = usePresentation();
  const current = sections[index];

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-bg/80 backdrop-blur">
      <div className="shell flex items-center justify-between gap-4 px-6 py-4 sm:px-8">
        <Link
          href="/"
          onClick={(event) => {
            if (!isPlainClick(event)) return;
            event.preventDefault();
            onNavigate('/');
          }}
          class="group"
        >
          <span
            aria-hidden
            className="transition-transform duration-300 ease-product group-hover:-translate-x-0.5 motion-reduce:transition-none"
          >
            ←
          </span>
          joseph balzac
        </Link>

        <div className="flex items-center gap-3">
          <span
            className="hidden font-mono text-[11px] text-faint sm:inline"
            aria-hidden
          >
            <span className="tabular-nums">{current.number}</span>
            <span className="mx-1.5 opacity-50">/</span>
            {current.title.toLowerCase()}
          </span>
          <Button onClick={toggle} aria-pressed={active}>
            {active ? 'exit present' : 'present'}
            <kbd className="hidden font-mono text-[10px] text-faint not-italic sm:inline">
              P
            </kbd>
          </Button>
        </div>
      </div>
    </header>
  );
}

function CaseStudyBody({ onNavigate }: { onNavigate: (to: string) => void }) {
  const { active } = usePresentation();

  return (
    <div className="theme-assistant min-h-screen bg-bg text-ink">
      <SkipLink href="#intro">Skip to case study</SkipLink>

      <CaseNav onNavigate={onNavigate} />

      <main
        /* Bottom padding clears the presentation bar so the last section
           is never trapped underneath it. */
        className={active ? 'pb-28' : undefined}
      >
        <CaseHero />
        <Introduction />
        <ProductExperience />
        <InteractionDesign />
        <Production />
        <Sharing />
        <Engineering />
      </main>

      {active ? null : <Footer />}
      <PresentationBar />
    </div>
  );
}

export function AssistantCaseStudy({
  onNavigate,
}: {
  onNavigate: (to: string) => void;
}) {
  useEffect(() => {
    const previous = document.title;
    document.title = 'ai interface — case study | joseph balzac';
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <PresentationProvider>
      <CaseStudyBody onNavigate={onNavigate} />
    </PresentationProvider>
  );
}
