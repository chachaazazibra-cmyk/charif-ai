export type MessageRole = 'user' | 'model';

export type FocusMode = 'all' | 'studies' | 'coding' | 'writing' | 'brainstorming';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  text: string;
  createdAt: number;
  error?: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  focusMode: FocusMode;
  createdAt: number;
  updatedAt: number;
}
