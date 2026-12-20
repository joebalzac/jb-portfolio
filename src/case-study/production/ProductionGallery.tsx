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
        note="Retry when a retry can help, and always say what happened in plain words."
        footer="Built with automatic retries, growing waits between tries and a time limit"
        span
      >
        {(inView) => <FailureTile key={resetToken} inView={inView} />}
      </Tile>

      <Tile
        label="When it’s slow"
        note="A quick answer and a ten-second wait shouldn’t look the same."
        footer="Built with a client-side timer and requests that can be cancelled"
      >
        {(inView) => <LatencyTile key={resetToken} inView={inView} />}
      </Tile>

      <Tile
        label="When the prompt is wrong"
        note="Catch problems while people type, and never lose their draft."
        footer="Built with checks as you type, checks on the server and screen reader support"
      >
        <InputTile key={resetToken} />
      </Tile>

      <Tile
        label="When there’s too much data"
        note="12,480 rows won’t fit in a chat. Load one page at a time, and skip pages people click past."
        footer="Built with server pagination, a search that waits for you to stop typing and cancelled requests"
        span
      >
        <PaginationTile key={resetToken} />
      </Tile>

      <Tile
        label="When the thread is long"
        note="Scroll up for older messages. Your place holds while they load."
        footer="Built with loading on scroll. Past about 1,000 messages, I’d only draw what’s on screen"
      >
        <HistoryTile key={resetToken} />
      </Tile>

      <Tile
        label="When the response is wrong"
        note="One broken part shouldn’t take down the whole answer."
        footer="Built with a check on every response, and an error boundary as backup"
      >
        <PayloadTile key={resetToken} />
      </Tile>

      <Tile
        label="When the text is long"
        note="Mockup text always fits. Real titles, links and notes don’t."
        footer="The “after” side uses the same components as the AI interface in section 01"
        span
      >
        <OverflowTile key={resetToken} />
      </Tile>
    </div>
  );
}
