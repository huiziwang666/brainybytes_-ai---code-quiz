export enum Topic {
  ML = 'Machine Learning',
  AI = 'Artificial Intelligence',
  SCRATCH = 'Scratch',
  SCRATCHJR = 'ScratchJr',
  ALGO = 'Algorithms',
  CUSTOM = 'My Worksheet'
}

export interface Question {
  questionText: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficultyLevel: number; // 1-6
}

export interface GameState {
  status: 'MENU' | 'PLAYING' | 'FEEDBACK' | 'GAME_OVER';
  topic: Topic | null;
  currentDifficulty: number;
  score: number;
  streak: number;
  lives: number;
  currentQuestion: Question | null;
  selectedOptionIndex: number | null;
  isAudioPlaying: boolean;
}

export interface CustomContent {
  data: string; // Base64
  mimeType: string;
}

export type AudioType = 'question' | 'explanation' | 'cheer' | 'oops';