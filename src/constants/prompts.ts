import type { FocusMode } from '../types/chat';

export interface FocusModeOption {
  id: FocusMode;
  label: string;
  description: string;
}

export const FOCUS_MODES: FocusModeOption[] = [
  {
    id: 'all',
    label: 'All Topics',
    description: 'Versatile assistance for any question or task',
  },
  {
    id: 'studies',
    label: 'Studies',
    description: 'Step-by-step explanations, study guides, and practice',
  },
  {
    id: 'coding',
    label: 'Coding',
    description: 'Architecture, debugging, and clean implementation',
  },
  {
    id: 'writing',
    label: 'Writing',
    description: 'Drafting, editing, tone refinement, and structure',
  },
  {
    id: 'brainstorming',
    label: 'Brainstorming',
    description: 'Fresh angles, creative ideation, and trade-off analysis',
  },
];

export interface StarterPrompt {
  mode: FocusMode;
  title: string;
  prompt: string;
}

export const STARTER_PROMPTS: Record<FocusMode, StarterPrompt[]> = {
  all: [
    {
      mode: 'studies',
      title: 'Explain a complex concept',
      prompt: 'Explain how quantum entanglement works using a clear everyday analogy, then give the core physics behind it.',
    },
    {
      mode: 'coding',
      title: 'Debug or optimize code',
      prompt: 'Write a clean, type-safe debounce hook in React with TypeScript and explain how it avoids stale closures.',
    },
    {
      mode: 'writing',
      title: 'Polish an important draft',
      prompt: 'Help me write a concise, persuasive project proposal email to a busy engineering lead.',
    },
    {
      mode: 'brainstorming',
      title: 'Brainstorm fresh angles',
      prompt: 'Give me 6 original workshop formats for teaching systems thinking to non-technical product teams.',
    },
  ],
  studies: [
    {
      mode: 'studies',
      title: 'Build a study roadmap',
      prompt: 'Create a 2-week structured study plan to master linear algebra foundations for machine learning.',
    },
    {
      mode: 'studies',
      title: 'Compare key theories',
      prompt: 'Compare Keynesian and Austrian economic models in a clear table with real-world historical examples.',
    },
    {
      mode: 'studies',
      title: 'Quiz me actively',
      prompt: 'Quiz me on cellular respiration with 5 progressive questions—wait for my answers before revealing the solutions.',
    },
    {
      mode: 'studies',
      title: 'Summarize dense material',
      prompt: 'Explain the historical causes and lasting constitutional impact of the Magna Carta in 5 clear takeaways.',
    },
  ],
  coding: [
    {
      mode: 'coding',
      title: 'Design an API schema',
      prompt: 'Design a clean REST API and database schema for a multi-tenant task management app with role permissions.',
    },
    {
      mode: 'coding',
      title: 'Optimize SQL queries',
      prompt: 'Explain how composite B-tree indexes work in PostgreSQL and when column order matters most.',
    },
    {
      mode: 'coding',
      title: 'Write a Python utility',
      prompt: 'Write an async Python rate-limited web fetcher using asyncio and explain how to test it cleanly.',
    },
    {
      mode: 'coding',
      title: 'Review architecture trade-offs',
      prompt: 'Compare Server-Sent Events (SSE) vs WebSockets for streaming AI responses and recommend when to pick each.',
    },
  ],
  writing: [
    {
      mode: 'writing',
      title: 'Refine clarity and tone',
      prompt: 'Rewrite a formal apology letter to a client so it sounds warm, accountable, and solution-oriented.',
    },
    {
      mode: 'writing',
      title: 'Outline a long-form essay',
      prompt: 'Outline a compelling 1,500-word essay on how urban architecture shapes community trust.',
    },
    {
      mode: 'writing',
      title: 'Draft release notes',
      prompt: 'Turn technical changelog bullets into clear, user-friendly product release notes.',
    },
    {
      mode: 'writing',
      title: 'Strengthen storytelling',
      prompt: 'Give me 3 opening hooks for a keynote talk about building resilient creative habits.',
    },
  ],
  brainstorming: [
    {
      mode: 'brainstorming',
      title: 'Explore product ideas',
      prompt: 'Brainstorm 5 focused micro-SaaS tools for independent translators and localization freelancers.',
    },
    {
      mode: 'brainstorming',
      title: 'Weigh strategic options',
      prompt: 'Help me evaluate opening a neighborhood specialty coffee bar vs an online roasted-to-order subscription.',
    },
    {
      mode: 'brainstorming',
      title: 'Name a new venture',
      prompt: 'Suggest 10 memorable, grounded brand names for a sustainable architectural lighting studio.',
    },
    {
      mode: 'brainstorming',
      title: 'Run a pre-mortem',
      prompt: 'Run a pre-mortem on launching an open-source developer tool: what are the top 5 ways it fails and how do we prevent each?',
    },
  ],
};

export interface LanguageSample {
  code: string;
  label: string;
  dir: 'ltr' | 'rtl';
  prompt: string;
}

export const LANGUAGE_SAMPLES: LanguageSample[] = [
  {
    code: 'en',
    label: 'English',
    dir: 'ltr',
    prompt: 'Give me a concise 5-point framework for learning any complex subject faster.',
  },
  {
    code: 'fr',
    label: 'Français',
    dir: 'ltr',
    prompt: 'Explique-moi clairement la différence entre la programmation synchrone et asynchrone avec un exemple concret.',
  },
  {
    code: 'ar',
    label: 'العربية',
    dir: 'rtl',
    prompt: 'اشرح لي كيف أخطط لمشروع برمجي ناجح من الفكرة حتى الإطلاق بخطوات عملية واضحة.',
  },
  {
    code: 'ja',
    label: '日本語',
    dir: 'ltr',
    prompt: '効率的な学習計画の立て方と、集中力を維持するための実践的なコツを教えてください。',
  },
  {
    code: 'es',
    label: 'Español',
    dir: 'ltr',
    prompt: 'Ayúdame a redactar un esquema claro para una presentación sobre energía renovable y ciudades inteligentes.',
  },
  {
    code: 'pt',
    label: 'Português',
    dir: 'ltr',
    prompt: 'Quais são as melhores práticas para estruturar um projeto React moderno e escalável?',
  },
  {
    code: 'it',
    label: 'Italiano',
    dir: 'ltr',
    prompt: 'Suggeriscimi cinque idee creative per migliorare la scrittura narrativa e rendere i dialoghi più naturali.',
  },
  {
    code: 'ru',
    label: 'Русский',
    dir: 'ltr',
    prompt: 'Объясни простыми словами, как работают нейронные сети и чем обучение с учителем отличается от обучения без учителя.',
  },
];
