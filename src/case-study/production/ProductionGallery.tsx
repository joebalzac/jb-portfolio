import { Tile } from '../Tile';
import { useDemoReset } from '../presentationContext';
import { FailureTile } from './FailureTile';
import { HistoryTile } from './HistoryTile';
import { InputTile } from './InputTile';
import { LatencyTile } from './LatencyTile';
import { OverflowTile } from './OverflowTile';
import { PaginationTile } from './PaginationTile';
import { PayloadTile } from './PayloadTile';

export function ProductionGallery() {
  const resetToken = useDemoReset();

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Tile
        label="When the request fails"
        note="Retry what a retry can fix, wait as long as the server asks, and say what happened in words someone can act on."
        footer="withRetry · exponential backoff with jitter · Retry-After · AbortSignal.timeout · request ref for support"
        span
      >
        {(inView) => <FailureTile key={resetToken} inView={inView} />}
      </Tile>

      <Tile
        label="When it's slow"
        note="The same request feels different at 150ms and at 10s, so the interface should too."
        footer="Timed from the client · stop calls AbortController.abort()"
      >
        {(inView) => <LatencyTile key={resetToken} inView={inView} />}
      </Tile>

      <Tile
        label="When the prompt is wrong"
        note="Client rules run as you type. Server rules come back onto the same field, with the draft intact."
        footer="aria-invalid + aria-describedby · in-flight ref stops double sends"
      >
        <InputTile key={resetToken} />
      </Tile>

      <Tile
        label="When there's too much data"
        note="12,480 rows can't go in a chat bubble. Same table renderer, fed one server page at a time. Click › quickly to see the aborts."
        footer="Server pagination · debounced search · superseded requests aborted · loading, empty and error each distinct"
        span
      >
        <PaginationTile key={resetToken} />
      </Tile>

      <Tile
        label="When the thread is long"
        note="Scroll up for older messages. Your place holds, and new replies only pull you down if you were already there."
        footer="IntersectionObserver · scroll anchoring in useLayoutEffect · past about 1,000 messages I'd add windowing"
      >
        <HistoryTile key={resetToken} />
      </Tile>

      <Tile
        label="When the response is wrong"
        note="Turn validation off to crash the real renderer on these payloads, then on to see the same data survive."
        footer="parseBlocks repairs what it can, drops what it can't and reports both · error boundary as the backstop"
      >
        <PayloadTile key={resetToken} />
      </Tile>

      <Tile
        label="When the text is long"
        note="The mock's copy was written to fit. Real titles, links and notes aren't. Same content, same box, before and after."
        footer="The production side is the real SuggestionCard and AssistantBlocks from section 01, which now carry these fixes"
        span
      >
        <OverflowTile key={resetToken} />
      </Tile>
    </div>
  );
}
