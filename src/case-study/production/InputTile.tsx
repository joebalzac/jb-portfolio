import { useEffect, useRef, useState } from 'react';
import { Button } from '../../ds';
import { Composer } from '../../components/assistant/Composer';
import { ApiError, isAbort, submitPrompt } from './api';
import { Readout } from './shared';

const MAX_CHARS = 2000;
const COUNT_FROM = MAX_CHARS * 0.8;
const format = (value: number) => value.toLocaleString('en-US');

const LONG_PASTE = 'Summarize every tour note from Caladan Lofts this quarter. '.repeat(45);

const PRESETS = [
  { label: 'too long', value: LONG_PASTE },
  { label: 'only spaces', value: '      ' },
  { label: 'unknown @mention', value: 'How is occupancy at @GhostLofts?' },
  { label: 'valid', value: 'How is occupancy at @Caladan?' },
] as const;

export function InputTile() {
  const [value, setValue] = useState<string>(PRESETS[0].value);
  const [scope, setScope] = useState('cross-org');
  const [mode, setMode] = useState('full');
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string>();
  const [log, setLog] = useState('nothing sent yet');
  const [requests, setRequests] = useState(0);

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
  };

  const submit = async () => {
    if (inFlight.current || clientError || serverError || !value.trim()) return;
    inFlight.current = true;
    setBusy(true);
    setRequests((count) => count + 1);
    controller.current = new AbortController();

    try {
      const { id } = await submitPrompt(value, controller.current.signal);
      setLog(`201 created · ${id}`);
      setValue('');
    } catch (error) {
      if (isAbort(error)) return;
      if (error instanceof ApiError) {
        setServerError(error.message);
        setLog(`422 rejected · ${error.requestId} · draft kept`);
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
          <Button key={preset.label} size="sm" onClick={() => edit(preset.value)}>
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

      <Readout>
        {format(value.length)} / {format(MAX_CHARS)} · {requests}{' '}
        {requests === 1 ? 'request' : 'requests'} · {log}
      </Readout>
    </div>
  );
}
