import { ArrowUpRight, Globe } from 'lucide-react';
import {
  FOCUS_MODES,
  LANGUAGE_SAMPLES,
  STARTER_PROMPTS,
} from '../constants/prompts';
import type { FocusMode } from '../types/chat';
import { BrandMark } from './BrandMark';

interface WelcomeScreenProps {
  focusMode: FocusMode;
  onSelectFocusMode: (mode: FocusMode) => void;
  onSelectPrompt: (prompt: string, mode?: FocusMode) => void;
}

export function WelcomeScreen({
  focusMode,
  onSelectFocusMode,
  onSelectPrompt,
}: WelcomeScreenProps) {
  const starters = STARTER_PROMPTS[focusMode] ?? STARTER_PROMPTS.all;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
      {/* Intro Header */}
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-blue-400">
          <BrandMark className="h-6 w-6" />
        </div>
        <h1 className="mx-auto max-w-xl font-display text-2xl font-semibold tracking-tight text-slate-900 text-balance sm:text-3xl dark:text-slate-50">
          How can I help you think, build, or write today?
        </h1>
        <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Ask anything across studies, coding, general knowledge, brainstorming, or writing. Write in any language—I will detect and respond fluently in yours.
        </p>
      </div>

      {/* Domain Focus Segmented Tabs */}
      <div className="mb-5 flex justify-center">
        <div
          role="tablist"
          aria-label="Assistant topic focus"
          className="inline-flex flex-wrap items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900"
        >
          {FOCUS_MODES.map((mode) => {
            const active = focusMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectFocusMode(mode.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Starter Prompt Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {starters.map((item) => (
          <button
            key={item.title}
            type="button"
            onClick={() => onSelectPrompt(item.prompt, item.mode)}
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-300 hover:bg-slate-50/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-blue-700/70 dark:hover:bg-slate-900"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.title}
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
              </div>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {item.prompt}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Multilingual Quick-Start Strip */}
      <div className="mt-7 border-t border-slate-200 pt-5 dark:border-slate-800">
        <div className="mb-3 flex items-center justify-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Globe className="h-3.5 w-3.5" />
          <span>Try a prompt in any language — automatic detection enabled</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {LANGUAGE_SAMPLES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              dir={lang.dir}
              onClick={() => onSelectPrompt(lang.prompt)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:text-blue-400"
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
