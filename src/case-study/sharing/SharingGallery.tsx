import { Tile } from '../Tile';
import { useDemoReset } from '../presentationContext';
import { AppTile } from './AppTile';
import { ServerTile } from './ServerTile';
import { SwapTile } from './SwapTile';

export function SharingGallery() {
  const resetToken = useDemoReset();

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Tile
        label="Saved for everyone"
        note="The list, the dashboard and the AI’s answer use the same hook. Mark a tour as done and all three update. If the save fails, they all change back."
        footer="Built with a small custom cache, similar to TanStack Query"
        span
      >
        <ServerTile key={resetToken} />
      </Tile>

      <Tile
        label="Change one side"
        note="Design can change the look and engineering can change the source. Neither has to wait for the other."
        footer="Both designs call the same useTours(). The API here is simulated."
      >
        <SwapTile key={resetToken} />
      </Tile>

      <Tile
        label="Across the app"
        note="A reply arrives word by word. Only the chat should update, not the whole app."
        footer="Built with a small shared store"
      >
        <AppTile key={resetToken} />
      </Tile>
    </div>
  );
}
