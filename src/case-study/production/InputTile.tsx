import { useEffect, useRef, useState } from 'react';
import { Button } from '../../ds';
import { Composer } from '../../components/assistant/Composer';
import { ApiError, isAbort, submitPrompt } from './api';
import { Caption } from './shared';

const MAX_CHARS = 2000;
const COUNT_FROM = MAX_CHARS * 0.8;
const format = (value: number) => value.toLocaleString('en-US');

const LONG_PASTE = 'Summarize every tour note from Caladan Lofts this quarter. '.repeat(45);

const PRESETS = [
  { label: 'too long', value: LONG_PASTE },
  { label: 'only spaces', value: '      ' },
  { label: 'unknown property', value: 'How is occupancy at @GhostLofts?' },
  { label: 'works', value: 'How is occupancy at @Caladan?' },
] as const;

export function InputTile() {
  const [value, setValue] = useState<string>(PRESETS[0].value);
  const [scope, setScope] = useState('cross-org');
  const [mode, setMode] = useState('full');
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string>();
  const [log, setLog] = useState('Not sent yet.');

  /* A ref, not state: two Enter presses can land before React re-renders. */
  const inFlight = useRef(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  const blank = value.length > 0 && value.trim().length === 0;
  const over = value.length - MAX_CHARS;
  const clientError =
    over > 0
      ? `${format(over)} characters over the limit. Trim it, or attach it as a file.`
      : undefined;

  const hint = blank
    ? 'Add a question to send.'
    : value.length >= COUNT_FROM && !clientError
      ? `${format(MAX_CHARS - value.length)} characters left.`
      : undefined;

  const edit = (next: string) => {
    setValue(next);
    /* The server's objection was to the old text, so it clears with an edit. */
    setServerError(undefined);
    setLog('Not sent yet.');
  };

  const submit = async () => {
    if (inFlight.current || clientError || serverError || !value.trim()) return;
    inFlight.current = true;
    setBusy(true);
    setLog('Checking with the server…');
    controller.current = new AbortController();

    try {
      await submitPrompt(value, controller.current.signal);
      setLog('Sent.');
      setValue('');
    } catch (error) {
      if (isAbort(error)) return;
      if (error instanceof ApiError) {
        setServerError(error.message);
        setLog('The server sent it back. Your draft is still here.');
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div role="group" aria-label="Try a prompt" className="flex flex-wrap gap-1.5">
        {PRESETS.map((preset) => (
          <Button
            key={preset.label}
            size="sm"
            tone={value === preset.value ? 'active' : 'ghost'}
            aria-pressed={value === preset.value}
            onClick={() => edit(preset.value)}>
            {preset.label}
          </Button>
        ))}
      </div>

      <Composer
        value={value}
        onChange={edit}
        onSubmit={() => void submit()}
        busy={busy}
        scope={scope}
        onScopeChange={setScope}
        mode={mode}
        onModeChange={setMode}
        error={clientError ?? serverError}
        hint={hint}
      />

      <Caption>
        {log} {format(value.length)} of {format(MAX_CHARS)} characters.
      </Caption>
    </div>
  );
}
