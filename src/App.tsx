import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Eraser,
  PanelLeft,
  PanelLeftClose,
  Plus,
  Undo2,
} from 'lucide-react';
import { ChatThread } from './components/ChatThread';
import { Composer } from './components/Composer';
import { Sidebar } from './components/Sidebar';
import { WelcomeScreen } from './components/WelcomeScreen';
import { useConversations } from './hooks/useConversations';
import { useTheme } from './hooks/useTheme';
import type { ChatMessage, FocusMode } from './types/chat';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const {
    conversations,
    activeConversation,
    createNewChat,
    selectConversation,
    setFocusMode,
    renameConversation,
    appendMessages,
    updateMessage,
    replaceMessagesFrom,
    clearCurrentChat,
    deleteConversation,
    clearAllHistory,
  } = useConversations();

  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1024;
    }
    return true;
  });
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [clearedBackup, setClearedBackup] = useState<{
    conversationId: string;
    title: string;
    messages: ChatMessage[];
  } | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const stopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
  }, []);

  // Cancel any active stream when switching or clearing chats
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const requestTitleInBackground = useCallback(
    async (conversationId: string, firstPrompt: string) => {
      try {
        const res = await fetch('/api/title', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: firstPrompt }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { title?: string };
        if (data.title && data.title.trim()) {
          renameConversation(conversationId, data.title.trim());
        }
      } catch {
        // Non-critical; keep fallback title
      }
    },
    [renameConversation],
  );

  const streamAssistantResponse = useCallback(
    async (
      conversationId: string,
      historyForApi: Array<{ role: 'user' | 'model'; text: string }>,
      assistantMessageId: string,
      focusMode: FocusMode,
      isFirstTurn: boolean,
      firstUserPrompt: string,
    ) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);

      let accumulated = '';

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: historyForApi,
            focusMode,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          let errMsg = `Request failed (${response.status})`;
          try {
            const errJson = (await response.json()) as { error?: string };
            if (errJson.error) errMsg = errJson.error;
          } catch {
            // Keep generic HTTP error
          }
          updateMessage(conversationId, assistantMessageId, (m) => ({
            ...m,
            error: errMsg,
          }));
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('Streaming response body unavailable.');
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            const lines = frame.split('\n');
            for (const line of lines) {
              if (!line.startsWith('data: ')) continue;
              const jsonStr = line.slice(6).trim();
              if (!jsonStr) continue;

              let event: { type?: string; text?: string; message?: string };
              try {
                event = JSON.parse(jsonStr) as {
                  type?: string;
                  text?: string;
                  message?: string;
                };
              } catch {
                continue;
              }

              if (event.type === 'chunk' && event.text) {
                accumulated += event.text;
                const snapshot = accumulated;
                updateMessage(conversationId, assistantMessageId, (m) => ({
                  ...m,
                  text: snapshot,
                }));
              } else if (event.type === 'error') {
                updateMessage(conversationId, assistantMessageId, (m) => ({
                  ...m,
                  error: event.message || 'An error occurred during generation.',
                }));
              }
            }
          }
        }

        if (isFirstTurn && accumulated.trim().length > 0) {
          void requestTitleInBackground(conversationId, firstUserPrompt);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Network error while communicating with Meridian.';
        updateMessage(conversationId, assistantMessageId, (m) => ({
          ...m,
          error: message,
        }));
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [requestTitleInBackground, updateMessage],
  );

  const sendMessage = useCallback(
    async (textOverride?: string, modeOverride?: FocusMode) => {
      const text = (textOverride ?? input).trim();
      if (!text || isStreaming || !activeConversation) return;

      const convId = activeConversation.id;
      const effectiveMode = modeOverride ?? activeConversation.focusMode;
      if (modeOverride && modeOverride !== activeConversation.focusMode) {
        setFocusMode(convId, modeOverride);
      }

      if (!textOverride) {
        setInput('');
      }
      setClearedBackup(null);

      const now = Date.now();
      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        text,
        createdAt: now,
      };
      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'model',
        text: '',
        createdAt: now + 1,
      };

      const isFirstTurn = activeConversation.messages.length === 0;
      const fallbackTitle =
        text.length > 42 ? `${text.slice(0, 42).trim()}...` : text;

      const historyForApi = [
        ...activeConversation.messages
          .filter((m) => m.text.trim().length > 0)
          .map((m) => ({ role: m.role, text: m.text })),
        { role: 'user' as const, text },
      ];

      appendMessages(convId, [userMsg, assistantMsg], fallbackTitle);

      await streamAssistantResponse(
        convId,
        historyForApi,
        assistantMsg.id,
        effectiveMode,
        isFirstTurn,
        text,
      );
    },
    [
      activeConversation,
      appendMessages,
      input,
      isStreaming,
      setFocusMode,
      streamAssistantResponse,
    ],
  );

  const handleRegenerate = useCallback(
    async (assistantIndex: number) => {
      if (isStreaming || !activeConversation) return;
      const targetMsg = activeConversation.messages[assistantIndex];
      if (!targetMsg || targetMsg.role !== 'model') return;

      const priorMessages = activeConversation.messages.slice(0, assistantIndex);
      const historyForApi = priorMessages
        .filter((m) => m.text.trim().length > 0)
        .map((m) => ({ role: m.role, text: m.text }));

      if (
        historyForApi.length === 0 ||
        historyForApi[historyForApi.length - 1].role !== 'user'
      ) {
        return;
      }

      const freshAssistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'model',
        text: '',
        createdAt: Date.now(),
      };

      replaceMessagesFrom(
        activeConversation.id,
        assistantIndex,
        freshAssistantMsg,
      );

      await streamAssistantResponse(
        activeConversation.id,
        historyForApi,
        freshAssistantMsg.id,
        activeConversation.focusMode,
        assistantIndex === 1,
        historyForApi[0].text,
      );
    },
    [activeConversation, isStreaming, replaceMessagesFrom, streamAssistantResponse],
  );

  const handleClearChat = () => {
    if (!activeConversation || activeConversation.messages.length === 0) return;
    stopGeneration();
    setClearedBackup({
      conversationId: activeConversation.id,
      title: activeConversation.title,
      messages: activeConversation.messages,
    });
    clearCurrentChat(activeConversation.id);
  };

  const handleUndoClear = () => {
    if (!clearedBackup) return;
    appendMessages(
      clearedBackup.conversationId,
      clearedBackup.messages,
      clearedBackup.title,
    );
    renameConversation(clearedBackup.conversationId, clearedBackup.title);
    setClearedBackup(null);
  };

  const handleNewChat = () => {
    stopGeneration();
    setClearedBackup(null);
    createNewChat(activeConversation?.focusMode ?? 'all');
  };

  const handleSelectConversation = (id: string) => {
    if (id === activeConversation?.id) return;
    stopGeneration();
    setClearedBackup(null);
    selectConversation(id);
  };

  const hasMessages = (activeConversation?.messages.length ?? 0) > 0;

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        conversations={conversations}
        activeId={activeConversation?.id ?? ''}
        isOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onRenameConversation={renameConversation}
        onDeleteConversation={(id) => {
          if (id === activeConversation?.id) stopGeneration();
          deleteConversation(id);
        }}
        onClearAllHistory={() => {
          stopGeneration();
          setClearedBackup(null);
          clearAllHistory();
        }}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="flex min-w-0 flex-1 flex-col bg-white dark:bg-slate-950">
        {/* Clean Single-Row Top Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 px-4 sm:px-6 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white shrink-0"
              aria-label={sidebarOpen ? 'Hide conversation history' : 'Show conversation history'}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeft className="h-4 w-4" />
              )}
            </button>

            <h2
              dir="auto"
              className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              {activeConversation?.title || 'New conversation'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleClearChat}
              disabled={!hasMessages}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              aria-label="Clear current chat"
            >
              <Eraser className="h-3.5 w-3.5" />
              <span>Clear chat</span>
            </button>

            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New chat</span>
            </button>
          </div>
        </header>

        {/* Undo Clear Chat Banner */}
        {clearedBackup && !hasMessages && (
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
              <span>Chat cleared.</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUndoClear}
                  className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setClearedBackup(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Chat Content or Empty State */}
        {hasMessages ? (
          <ChatThread
            messages={activeConversation.messages}
            isStreaming={isStreaming}
            onRegenerate={handleRegenerate}
          />
        ) : (
          <div className="flex flex-1 overflow-y-auto">
            <WelcomeScreen
              focusMode={activeConversation?.focusMode ?? 'all'}
              onSelectFocusMode={(mode) => {
                if (activeConversation) {
                  setFocusMode(activeConversation.id, mode);
                }
              }}
              onSelectPrompt={(prompt, mode) => {
                void sendMessage(prompt, mode);
              }}
            />
          </div>
        )}

        {/* Composer */}
        <Composer
          value={input}
          onChange={setInput}
          onSubmit={() => {
            void sendMessage();
          }}
          onStop={stopGeneration}
          isStreaming={isStreaming}
          focusMode={activeConversation?.focusMode ?? 'all'}
          onChangeFocusMode={(mode) => {
            if (activeConversation) {
              setFocusMode(activeConversation.id, mode);
            }
          }}
        />
      </main>
    </div>
  );
}
