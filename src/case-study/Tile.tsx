import { useEffect, useState, type ReactNode } from 'react';
import { Panel, cx } from '../ds';
import { useInView } from '../lib/useInView';

export function Tile({
  label,
  note,
  action,
  footer,
  children,
  span = false,
}: {
  label: string;
  note: string;
  action?: ReactNode;
  footer?: ReactNode;
  /** Receives whether the tile is on screen, so each demo can play itself. */
  children: ReactNode | ((inView: boolean) => ReactNode);
  span?: boolean;
}) {
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.15 });
  /* The entrance latches: a tile that faded back out on the way past would
     read as a glitch. `inView` stays live so the demos inside can pause. */
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    if (inView) setRevealed(true);
  }, [inView]);

  return (
    <div
      ref={ref}
      className={cx(
        'min-w-0 transition-[opacity,transform] duration-700 ease-product motion-reduce:transition-none',
        revealed ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
        span && 'lg:col-span-2',
      )}
    >
      <Panel class="h-full">
        <Panel.Header title={label} note={note} action={action} />
        <Panel.Body>
          {typeof children === 'function' ? children(inView) : children}
        </Panel.Body>
        {footer ? <Panel.Footer>{footer}</Panel.Footer> : null}
      </Panel>
    </div>
  );
}
