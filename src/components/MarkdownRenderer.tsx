import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

interface CodeBlockProps {
  language?: string;
  children: string;
}

function CodeBlock({ language, children }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(children);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      dir="ltr"
      className="my-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-950 text-slate-100 dark:border-slate-800"
    >
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-2 text-xs text-slate-400">
        <span className="font-mono font-medium lowercase">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 whitespace-nowrap shrink-0"
          aria-label="Copy code snippet"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed font-mono">
        <code>{children}</code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="space-y-3 text-[15px] leading-[1.7] text-slate-800 dark:text-slate-200">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }: { children?: ReactNode }) => (
            <h1
              dir="auto"
              className="mt-5 mb-2 font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 first:mt-0"
            >
              {children}
            </h1>
          ),
          h2: ({ children }: { children?: ReactNode }) => (
            <h2
              dir="auto"
              className="mt-4 mb-2 font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50 first:mt-0"
            >
              {children}
            </h2>
          ),
          h3: ({ children }: { children?: ReactNode }) => (
            <h3
              dir="auto"
              className="mt-3 mb-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100 first:mt-0"
            >
              {children}
            </h3>
          ),
          p: ({ children }: { children?: ReactNode }) => (
            <p dir="auto" className="my-2.5 first:mt-0 last:mb-0">
              {children}
            </p>
          ),
          ul: ({ children }: { children?: ReactNode }) => (
            <ul dir="auto" className="my-2.5 list-disc space-y-1.5 ps-6">
              {children}
            </ul>
          ),
          ol: ({ children }: { children?: ReactNode }) => (
            <ol dir="auto" className="my-2.5 list-decimal space-y-1.5 ps-6">
              {children}
            </ol>
          ),
          li: ({ children }: { children?: ReactNode }) => (
            <li dir="auto" className="leading-[1.65]">
              {children}
            </li>
          ),
          blockquote: ({ children }: { children?: ReactNode }) => (
            <blockquote
              dir="auto"
              className="my-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300"
            >
              {children}
            </blockquote>
          ),
          a: ({ href, children }: { href?: string; children?: ReactNode }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-600 underline decoration-blue-600/30 underline-offset-2 transition-colors hover:text-blue-700 hover:decoration-blue-600 dark:text-blue-400 dark:hover:text-blue-300"
            >
              {children}
            </a>
          ),
          hr: () => (
            <hr className="my-4 border-slate-200 dark:border-slate-800" />
          ),
          table: ({ children }: { children?: ReactNode }) => (
            <div className="my-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full border-collapse text-left text-sm tabular-nums">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }: { children?: ReactNode }) => (
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              {children}
            </thead>
          ),
          th: ({ children }: { children?: ReactNode }) => (
            <th dir="auto" className="px-3.5 py-2.5">
              {children}
            </th>
          ),
          td: ({ children }: { children?: ReactNode }) => (
            <td
              dir="auto"
              className="border-t border-slate-200 px-3.5 py-2.5 text-slate-700 dark:border-slate-800 dark:text-slate-300"
            >
              {children}
            </td>
          ),
          code: ({
            className,
            children,
          }: {
            className?: string;
            children?: ReactNode;
          }) => {
            const match = /language-(\w+)/.exec(className || '');
            const rawText = String(children ?? '').replace(/\n$/, '');
            const isBlock = Boolean(match) || rawText.includes('\n');

            if (isBlock) {
              return <CodeBlock language={match?.[1]}>{rawText}</CodeBlock>;
            }

            return (
              <code
                dir="ltr"
                className="rounded-md border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 text-[13px] font-mono text-slate-800 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-200"
              >
                {children}
              </code>
            );
          },
          pre: ({ children }: { children?: ReactNode }) => <>{children}</>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
