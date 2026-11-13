import { Tile } from '../Tile';
import { useDemoReset } from '../presentationContext';
import { AppTile } from './AppTile';
import { LocalTile } from './LocalTile';
import { ServerTile } from './ServerTile';

export function SharingGallery() {
  const resetToken = useDemoReset();

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Tile
        label="Inside a component"
        note="Events in, state out. One reducer owns every transition, and anything that can be computed is computed during render, never stored."
        footer="useReducer · typed events · derived values. The real Composer works the same way: attachments and dictation stay inside it, and only the draft, scope and mode its parent reads are lifted."
      >
        <LocalTile key={resetToken} />
      </Tile>

      <Tile
        label="Across the app"
        note="Four parts of the interface read one store. Switch how it reaches them, then change something and watch which ones re-render."
        footer="useSyncExternalStore · selectors compared with Object.is. Context still suits values that rarely change, like the signed-in user or the theme."
      >
        <AppTile key={resetToken} />
      </Tile>

      <Tile
        label="From the server"
        note="Three views, one cache entry, one request. A save shows everywhere at once and rolls back everywhere if the server says no."
        footer="Request dedupe · stale-while-revalidate · optimistic writes kept as layers over server data, so a failure drops only its own layer and two saves in flight can't overwrite each other."
        span
      >
        <ServerTile key={resetToken} />
      </Tile>
    </div>
  );
}
