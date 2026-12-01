import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  Check,
  Copy,
  RotateCcw,
} from 'lucide-react';
import type { ChatMessage } from '../types/chat';
import { BrandMark } from './BrandMark';
import { MarkdownRenderer } from './MarkdownRenderer';

interface ChatThreadProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  onRegenerate: (assistantIndex: number) => void;
}

function formatTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(ts);
  } catch {
    return '';
  }
}

export function ChatThread({
  messages,
  isStreaming,
  onRegenerate,
}: ChatThreadProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomAnchorRef = useRef<HTMLDivElement>(null);
  const [userScrolledUp, setUserScrolledUp] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setUserScrolledUp(distanceFromBottom > 120);
  };

  useEffect(() => {
    if (!userScrolledUp) {
      bottomAnchorRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [messages, userScrolledUp]);

  const scrollToBottom = () => {
    setUserScrolledUp(false);
    bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div className="relative flex-1 overflow-hidden">
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="h-full overflow-y-auto px-4 py-6 sm:px-6"
      >
        <div className="mx-auto max-w-3xl space-y-6 pb-4">
          {messages.map((msg, idx) => {
            const isLast = idx === messages.length - 1;

            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex flex-col items-end">
                  <div
                    dir="auto"
                    className="max-w-[85%] rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-[15px] leading-[1.6] text-slate-900 whitespace-pre-wrap break-words dark:border-slate-800 dark:bg-slate-800/90 dark:text-slate-100"
                  >
                    {msg.text}
                  </div>
                  <span className="mt-1 px-1 text-[11px] text-slate-400 tabular-nums dark:text-slate-500">
                    {formatTime(msg.createdAt)}
                  </span>
                </div>
              );
            }

            const showThinking = isLast && isStreaming && !msg.text && !msg.error;

            return (
              <div key={msg.id} className="group flex items-start gap-3.5">
                <div
                  aria-hidden="true"
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-blue-400"
                >
                  <BrandMark className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1">
                  {showThinking ? (
                    <div className="flex items-center gap-2 py-1.5 text-sm text-slate-500 dark:text-slate-400">
                      <span className="inline-flex gap-1" aria-hidden="true">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.24s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.12s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
                      </span>
                      <span>Thinking...</span>
                    </div>
                  ) : (
                    <>
                      {msg.text && <MarkdownRenderer content={msg.text} />}

                      {msg.error && (
                        <div
                          role="alert"
                          className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
                        >
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                            <span>{msg.error}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRegenerate(idx)}
                            disabled={isStreaming}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50 dark:border-rose-800 dark:bg-rose-900/40 dark:text-rose-200 dark:hover:bg-rose-900/70 whitespace-nowrap shrink-0"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Retry</span>
                          </button>
                        </div>
                      )}

                      {(!isLast || !isStreaming) && msg.text && (
                        <div className="mt-2.5 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.text)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 whitespace-nowrap"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  Copied
                                </span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onRegenerate(idx)}
                            disabled={isStreaming}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 whitespace-nowrap"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Regenerate</span>
                          </button>

                          <span className="ml-auto text-[11px] text-slate-400 tabular-nums dark:text-slate-500">
                            {formatTime(msg.createdAt)}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={bottomAnchorRef} />
        </div>
      </div>

      {userScrolledUp && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="Scroll to latest message"
          className="absolute bottom-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <ArrowDown className="h-3.5 w-3.5" />
          <span>Latest</span>
        </button>
      )}
    </div>
  );
}
