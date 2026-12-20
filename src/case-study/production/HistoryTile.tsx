import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../../ds';
import { AssistantBlocks } from '../../components/assistant/AssistantBlocks';
import { userMessageText } from '../../components/assistant/conversations';
import {
  fetchHistory,
  HISTORY_TOTAL,
  historyMessage,
  isAbort,
  type HistoryMessage,
} from './api';
import { AiRow, Caption, Readout, UserBubble } from './shared';

const PAGE_SIZE = 12;
/** How near the bottom still counts as following along. */
const STICK_PX = 48;

type LoadState = 'idle' | 'loading' | 'error' | 'end';

export function HistoryTile() {
  const scroller = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<HistoryMessage[]>([]);
  const [load, setLoad] = useState<LoadState>('loading');
  const [failNext, setFailNext] = useState(false);
  const [unread, setUnread] = useState(0);
  const [total, setTotal] = useState(HISTORY_TOTAL);

  const oldest = useRef(HISTORY_TOTAL);
  const loading = useRef(false);
  const failNextRef = useRef(false);
  const atBottom = useRef(true);
  const controller = useRef<AbortController | null>(null);
  /** Distance from the bottom, captured before the DOM grows above the reader. */
  const anchor = useRef<number | null>(null);
  const followNewest = useRef(true);

  const loadOlder = useCallback(async () => {
    if (loading.current || oldest.current <= 0) return;
    loading.current = true;
    setLoad('loading');
    const fail = failNextRef.current;
    failNextRef.current = false;
    setFailNext(false);
    controller.current = new AbortController();

    try {
      const page = await fetchHistory({
        before: oldest.current,
        limit: PAGE_SIZE,
        fail,
        signal: controller.current.signal,
      });
      const node = scroller.current;
      if (node && !followNewest.current) {
        anchor.current = node.scrollHeight - node.scrollTop;
      }
      oldest.current -= page.messages.length;
      setMessages((current) => [...page.messages, ...current]);
      setLoad(page.hasMore ? 'idle' : 'end');
    } catch (error) {
      if (!isAbort(error)) setLoad('error');
    } finally {
      loading.current = false;
    }
  }, []);

  useEffect(() => {
    void loadOlder();
    return () => {
      controller.current?.abort();
      loading.current = false;
      oldest.current = HISTORY_TOTAL;
    };
  }, [loadOlder]);

  /* Before paint, so a prepend never shows as a jump. `overflow-anchor` would
     cover most of this, but Safari does not implement it. */
  useLayoutEffect(() => {
    const node = scroller.current;
    if (!node || messages.length === 0) return;
    if (followNewest.current) {
      node.scrollTop = node.scrollHeight;
      followNewest.current = false;
    } else if (anchor.current !== null) {
      node.scrollTop = node.scrollHeight - anchor.current;
      anchor.current = null;
    }
  }, [messages]);

  /* Observes the top of the list inside its own scroller, not the page. */
  useEffect(() => {
    const root = scroller.current;
    const target = sentinel.current;
    if (!root || !target || load !== 'idle') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void loadOlder();
      },
      { root, rootMargin: '120px 0px 0px 0px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [load, loadOlder]);

  const onScroll = () => {
    const node = scroller.current;
    if (!node) return;
    atBottom.current =
      node.scrollHeight - node.scrollTop - node.clientHeight < STICK_PX;
    if (atBottom.current) setUnread(0);
  };

  /* A new reply follows the reader only if they were already at the bottom. */
  const receive = () => {
    followNewest.current = atBottom.current;
    if (!atBottom.current) setUnread((count) => count + 1);
    setMessages((current) => [...current, historyMessage(total)]);
    setTotal((count) => count + 1);
  };

  const jumpToLatest = () => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
    setUnread(0);
  };

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          size="sm"
          aria-pressed={failNext}
          tone={failNext ? 'active' : 'ghost'}
          onClick={() => {
            failNextRef.current = !failNext;
            setFailNext(!failNext);
          }}
        >
          make the next load fail
        </Button>
        <Button size="sm" onClick={receive} disabled={messages.length === 0}>
          new message arrives
        </Button>
      </div>

      <div className="relative min-h-0">
        <div
          ref={scroller}
          onScroll={onScroll}
          role="log"
          aria-label="Conversation history"
          tabIndex={0}
          /* Chaining would scroll the page when the thread hits its top edge,
             right as the next page of history is arriving. */
          className="flex h-96 flex-col gap-3 overflow-y-auto overscroll-contain rounded-field border border-app-line bg-product-bg p-3.5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          style={{ overflowAnchor: 'none' }}
        >
          {/* Fixed height, so swapping its contents cannot shift the thread. */}
          <div
            ref={sentinel}
            className="flex h-8 shrink-0 items-center justify-center gap-2 text-center"
          >
            {load === 'loading' ? (
              <span className="font-mono text-xs text-muted motion-safe:animate-working-pulse">
                loading earlier messages
              </span>
            ) : null}
            {load === 'end' ? <Readout>Start of conversation</Readout> : null}
            {load === 'error' ? (
              <>
                <span role="alert" className="text-xs text-product-alert">
                  Couldn’t load earlier messages.
                </span>
                <Button size="sm" onClick={() => void loadOlder()}>
                  retry
                </Button>
              </>
            ) : null}
          </div>

          {messages.map((message) => (
            <div key={message.id} className="flex flex-col gap-1">
              <span
                className={`font-mono text-xs text-faint ${
                  message.role === 'user' ? 'self-end' : ''
                }`}
              >
                #{message.id + 1}
              </span>
              {message.role === 'user' ? (
                <UserBubble>{userMessageText(message)}</UserBubble>
              ) : (
                <AiRow>
                  <AssistantBlocks blocks={message.blocks} />
                </AiRow>
              )}
            </div>
          ))}
        </div>

        {unread > 0 ? (
          <div className="absolute inset-x-0 bottom-3 flex justify-center">
            <Button size="sm" tone="product" onClick={jumpToLatest}>
              {unread} new {unread === 1 ? 'message' : 'messages'} ↓
            </Button>
          </div>
        ) : null}
      </div>

      <Caption>
        Showing {messages.length} of {total} messages. Scroll up to load more.
      </Caption>
    </div>
  );
}
