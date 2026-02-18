export type ViewState = 'login' | 'dashboard' | 'onboarding' | 'level' | 'report';

export type LevelId = 1 | 2 | 3;
export type LevelStage = 'material' | 'practice' | 'simulation' | 'remedial';

export interface UserProgress {
  unlockedLevels: LevelId[];
  scores: {
    diagnostic: number;
    level1: number;
    level2: number;
    level3: number;
  };
  name: string;
}

export interface Question {
  id: string;
  type: 'multiple-choice' | 'gap-fill' | 'true-false';
  audioScript: string; // The text to be spoken
  questionText: string; // The text displayed (the question)
  options?: string[];
  correctAnswer: string | number; // String for gap fill, index number for MC
  explanation?: string;
}

export interface LearningMaterial {
  title: string;
  content: string; // Markdown or plain text
  audioScript?: string; // Optional audio explanation
  examples: { text: string; audio: string }[];
}

export interface LevelConfig {
  id: LevelId;
  name: string;
  description: string;
  subTitle: string;
  focus: string;
}

export interface GeneratedContent {
  materials?: LearningMaterial;
  questions: Question[];
}
