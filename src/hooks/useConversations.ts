import { useCallback, useEffect, useState } from 'react';
import type { ChatMessage, Conversation, FocusMode } from '../types/chat';

const STORAGE_KEY = 'meridian_conversations_v1';
const ACTIVE_ID_KEY = 'meridian_active_conversation_v1';

function createEmptyConversation(focusMode: FocusMode = 'all'): Conversation {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    title: 'New conversation',
    messages: [],
    focusMode,
    createdAt: now,
    updatedAt: now,
  };
}

function loadInitialConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter(
          (item): item is Conversation =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.title === 'string' &&
            Array.isArray(item.messages),
        );
      }
    }
  } catch {
    // Fallback to fresh conversation
  }
  return [createEmptyConversation()];
}

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>(loadInitialConversations);
  const [activeId, setActiveId] = useState<string>(() => {
    try {
      const savedActive = localStorage.getItem(ACTIVE_ID_KEY);
      if (savedActive) {
        return savedActive;
      }
    } catch {
      // Ignore
    }
    return '';
  });

  // Ensure activeId always points to an existing conversation
  const resolvedActive =
    conversations.find((c) => c.id === activeId) ?? conversations[0];

  useEffect(() => {
    if (resolvedActive && resolvedActive.id !== activeId) {
      setActiveId(resolvedActive.id);
    }
  }, [resolvedActive, activeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
      if (resolvedActive?.id) {
        localStorage.setItem(ACTIVE_ID_KEY, resolvedActive.id);
      }
    } catch {
      // Ignore quota errors cleanly
    }
  }, [conversations, resolvedActive]);

  const createNewChat = useCallback((focusMode: FocusMode = 'all'): Conversation => {
    // If current active conversation is already empty, reuse it cleanly
    const current = conversations.find((c) => c.id === activeId);
    if (current && current.messages.length === 0) {
      if (current.focusMode !== focusMode) {
        setConversations((prev) =>
          prev.map((c) => (c.id === current.id ? { ...c, focusMode } : c)),
        );
      }
      return current;
    }
    const fresh = createEmptyConversation(focusMode);
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    return fresh;
  }, [conversations, activeId]);

  const selectConversation = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const setFocusMode = useCallback((conversationId: string, focusMode: FocusMode) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, focusMode } : c)),
    );
  }, []);

  const renameConversation = useCallback((conversationId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, title: trimmed } : c)),
    );
  }, []);

  const appendMessages = useCallback(
    (conversationId: string, newMessages: ChatMessage[], autoTitle?: string) => {
      const now = Date.now();
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== conversationId) return c;
          const nextTitle =
            autoTitle && c.messages.length === 0 && c.title === 'New conversation'
              ? autoTitle
              : c.title;
          return {
            ...c,
            title: nextTitle,
            messages: [...c.messages, ...newMessages],
            updatedAt: now,
          };
        }),
      );
    },
    [],
  );

  const updateMessage = useCallback(
    (conversationId: string, messageId: string, updater: (msg: ChatMessage) => ChatMessage) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== conversationId) return c;
          return {
            ...c,
            messages: c.messages.map((m) => (m.id === messageId ? updater(m) : m)),
            updatedAt: Date.now(),
          };
        }),
      );
    },
    [],
  );

  const replaceMessagesFrom = useCallback(
    (conversationId: string, keepCount: number, newAssistantMsg: ChatMessage) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== conversationId) return c;
          return {
            ...c,
            messages: [...c.messages.slice(0, keepCount), newAssistantMsg],
            updatedAt: Date.now(),
          };
        }),
      );
    },
    [],
  );

  const clearCurrentChat = useCallback((conversationId: string) => {
    const now = Date.now();
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              title: 'New conversation',
              messages: [],
              updatedAt: now,
            }
          : c,
      ),
    );
  }, []);

  const deleteConversation = useCallback(
    (conversationId: string) => {
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== conversationId);
        if (remaining.length === 0) {
          const fresh = createEmptyConversation();
          setActiveId(fresh.id);
          return [fresh];
        }
        if (conversationId === activeId) {
          setActiveId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeId],
  );

  const clearAllHistory = useCallback(() => {
    const fresh = createEmptyConversation();
    setConversations([fresh]);
    setActiveId(fresh.id);
  }, []);

  return {
    conversations,
    activeConversation: resolvedActive,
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
  };
}
