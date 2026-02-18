import { GoogleGenAI, Type } from "@google/genai";
import { Question, LearningMaterial, GeneratedContent, LevelId, LevelStage } from "../types";

// Helper to get API key safely
const getApiKey = () => process.env.API_KEY || '';

const ai = new GoogleGenAI({ apiKey: getApiKey() });

const modelName = 'gemini-3-flash-preview';

/**
 * Generates questions for Diagnostic or Simulations
 */
export const generateQuestions = async (
  level: LevelId | 'diagnostic', 
  count: number = 5,
  context?: string
): Promise<Question[]> => {
  if (!getApiKey()) {
    console.warn("No API Key found. Returning mock data.");
    return getMockQuestions(level);
  }

  let prompt = "";
  if (level === 'diagnostic') {
    prompt = `Generate ${count} mixed difficulty English listening questions for Grade 10 students. 
    Include phonetics, short dialogues, and monologues. 
    Format: JSON.`;
  } else {
    const focus = level === 1 ? "Phonetics and Vocabulary (Adjectives, Sounds)" : 
                  level === 2 ? "Short Dialogues, Prepositions, Phrases" : 
                  "Long Monologues, Inference, Summarizing";
    prompt = `Generate ${count} English listening questions for Grade 10, Level ${level} focus: ${focus}. 
    Context: ${context || "General TKA preparation"}.
    Format: JSON.`;
  }

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              type: { type: Type.STRING, enum: ['multiple-choice'] },
              audioScript: { type: Type.STRING, description: "The text that will be read aloud to the student." },
              questionText: { type: Type.STRING, description: "The question displayed on screen." },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctAnswer: { type: Type.NUMBER, description: "Index of the correct option (0-3)" },
              explanation: { type: Type.STRING }
            },
            required: ['id', 'type', 'audioScript', 'questionText', 'options', 'correctAnswer']
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from AI");
    return JSON.parse(text) as Question[];

  } catch (error) {
    console.error("Gemini API Error:", error);
    return getMockQuestions(level);
  }
};

/**
 * Generates Learning Material
 */
export const generateMaterial = async (level: LevelId, topic: string): Promise<LearningMaterial> => {
  if (!getApiKey()) {
    return getMockMaterial(level);
  }

  const prompt = `Create a short, engaging English listening lesson for Grade 10 students.
  Level: ${level}. Topic: ${topic}.
  Structure: Title, Main Explanation, and 3 Short Examples with audio scripts.
  Format: JSON.`;

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            content: { type: Type.STRING, description: "The core lesson text (markdown supported)." },
            audioScript: { type: Type.STRING, description: "A summary of the lesson to be read aloud." },
            examples: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING, description: "Example text shown." },
                  audio: { type: Type.STRING, description: "Audio script for the example." }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response");
    return JSON.parse(text) as LearningMaterial;

  } catch (error) {
    console.error("Gemini Material Error", error);
    return getMockMaterial(level);
  }
};


// --- MOCK FALLBACKS ---

const getMockQuestions = (level: LevelId | 'diagnostic'): Question[] => {
  return Array.from({ length: 5 }).map((_, i) => ({
    id: `mock-${i}`,
    type: 'multiple-choice',
    audioScript: level === 1 
      ? "Please identify the adjective in this sentence: The cat is fluffy." 
      : "Listen to the conversation. Man: Are you coming to the party? Woman: I might, but I have to finish my homework first. Question: Why might the woman not go to the party?",
    questionText: level === 1 ? "Which word is the adjective?" : "What is the woman's reason?",
    options: level === 1 ? ["Cat", "Fluffy", "Is", "The"] : ["She is sick", "She has homework", "She dislikes parties", "She is tired"],
    correctAnswer: 1,
    explanation: "Mock explanation provided because API key is missing."
  }));
};

const getMockMaterial = (level: LevelId): LearningMaterial => ({
  title: `Level ${level} Concept (Mock)`,
  content: "This is a placeholder lesson because the API Key is missing. Please configure the API Key to generate real content.",
  examples: [
    { text: "Example 1", audio: "This is audio for example 1" }
  ]
});
