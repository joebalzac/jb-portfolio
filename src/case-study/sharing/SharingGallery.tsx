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
        label="In one spot"
        note="Only the message box needs this information, so it stays in the message box. Type, attach a file or send."
        footer="Built with useReducer"
      >
        <LocalTile key={resetToken} />
      </Tile>

      <Tile
        label="Across the app"
        note="Four parts of the screen share the same information. Change something and see which parts update."
        footer="Built with a small shared store"
      >
        <AppTile key={resetToken} />
      </Tile>

      <Tile
        label="Saved for everyone"
        note="Mark a tour as done. All three places update right away, and if the save fails, they all change back."
        footer="Built with a small custom cache, similar to TanStack Query"
        span
      >
        <ServerTile key={resetToken} />
      </Tile>
    </div>
  );
}
