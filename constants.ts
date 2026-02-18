import { LevelConfig } from './types';

export const LEVEL_CONFIGS: Record<number, LevelConfig> = {
  1: {
    id: 1,
    name: "The Decoder",
    subTitle: "Phonetics & Vocab",
    description: "Master basic perception, distinguishing sounds, and building core vocabulary.",
    focus: "Adjectives, Sounds, & Basic Imagery"
  },
  2: {
    id: 2,
    name: "The Connector",
    subTitle: "Sentence & Detail",
    description: "Focus on local meaning, connecting phrases, and catching specific details.",
    focus: "Prepositions, Phrases, & Short Dialogues"
  },
  3: {
    id: 3,
    name: "The Strategist",
    subTitle: "Discourse & Inference",
    description: "Understand global meaning, monologues, and inferred information.",
    focus: "Monologues, Inference, & Note Taking"
  }
};

export const PASSING_SCORE = 75;
export const DIAGNOSTIC_THRESHOLD_L1 = 40;
export const DIAGNOSTIC_THRESHOLD_L2 = 70;
