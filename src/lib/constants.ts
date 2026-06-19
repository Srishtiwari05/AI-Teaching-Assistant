export const APP_NAME = 'AI Teaching Assistant';
export const APP_TAGLINE = 'Haryana Government Schools';

export const DEFAULT_GRADE = 6;
export const DEFAULT_SUBJECT = 'Science';
export const DEFAULT_LANGUAGE = 'hinglish';
export const DEFAULT_QUIZ_COUNT = 5;
export const DEFAULT_DIFFICULTY = 'easy';
export const QUIZ_TIME_LIMIT = 120; // seconds

export const SUPPORTED_INTENTS = ['EXPLAIN', 'QUIZ', 'TRANSLATE', 'REPEAT', 'SHOW_ANSWERS', 'NEXT'] as const;

export const INTENT_LABELS: Record<string, { emoji: string; label: string; color: string }> = {
  EXPLAIN: { emoji: '📖', label: 'Explain', color: '#6c63ff' },
  QUIZ: { emoji: '📝', label: 'Quiz', color: '#00d4aa' },
  TRANSLATE: { emoji: '🔄', label: 'Translate', color: '#ffb347' },
  REPEAT: { emoji: '🔁', label: 'Repeat', color: '#74c0fc' },
  SHOW_ANSWERS: { emoji: '✅', label: 'Show Answers', color: '#51cf66' },
  NEXT: { emoji: '⏭️', label: 'Next', color: '#74c0fc' },
  UNKNOWN: { emoji: '❓', label: 'Unknown', color: '#ff6b6b' },
};

export const QUICK_ACTIONS = [
  {
    id: 'explain',
    icon: '📖',
    title: 'Explain a Concept',
    subtitle: 'Say: "Explain Photosynthesis"',
    gradient: 'linear-gradient(135deg, #6c63ff22, #a855f722)',
  },
  {
    id: 'quiz',
    icon: '📝',
    title: 'Generate Quiz',
    subtitle: 'Say: "Create 5 MCQs"',
    gradient: 'linear-gradient(135deg, #00d4aa22, #00b4d822)',
  },
  {
    id: 'translate',
    icon: '🔄',
    title: 'Translate Content',
    subtitle: 'Say: "Hindi mein samjhao"',
    gradient: 'linear-gradient(135deg, #ffb34722, #ff634722)',
  },
];

export const SAMPLE_COMMANDS = [
  'Explain Photosynthesis for Class 6',
  'Water Cycle samjhao',
  'Create a quiz on Fractions',
  'Generate 5 MCQs on Solar System',
  'Newton ke laws batao Class 8',
];
