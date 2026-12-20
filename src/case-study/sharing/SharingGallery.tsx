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
        label="Saved for everyone"
        note="The list, dashboard and menu all use the same hook. Mark a tour as done and all three update. If the save fails, they all change back."
        footer="Built with a small custom cache, similar to TanStack Query"
        span
      >
        <ServerTile key={resetToken} />
      </Tile>

      <Tile
        label="Before you send"
        note="Not everything needs sharing. A draft stays in the message box until you press send."
        footer="Built with useReducer"
      >
        <LocalTile key={resetToken} />
      </Tile>

      <Tile
        label="Across the app"
        note="Sharing shouldn’t slow the app down. When something changes, only the parts that use it update."
        footer="Built with a small shared store"
      >
        <AppTile key={resetToken} />
      </Tile>
    </div>
  );
}
