import os
import json
import time
from google import genai
from google.genai import types
from dotenv import load_dotenv

load_dotenv()

# --- CONSTANTS ---
MODEL_NAME = "gemini-2.0-flash" 

# --- MOCK DATA POOLS ---
MOCK_POOL = {
    1: [
        {"q": "Identify the adjective: The huge elephant walked slowly.", "s": "The huge elephant walked slowly.", "o": ["Elephant", "Huge", "Walked", "Slowly"], "c": 1},
        {"q": "Which word sounds like 'Cat'?", "s": "Please select the word that rhymes with Cat. Is it: 1. Dog, 2. Bat, 3. Car, 4. Cut.", "o": ["Dog", "Bat", "Car", "Cut"], "c": 1},
        {"q": "What is the emotion in the voice?", "s": "(Angrily) I told you not to touch that!", "o": ["Happy", "Sad", "Angry", "Calm"], "c": 2},
        {"q": "Choose the correct word.", "s": "The sun is very ____ today.", "o": ["Bright", "Night", "Cold", "Dark"], "c": 0},
        {"q": "Listen to the sound 'Sheep'.", "s": "Which animal makes a 'Baa' sound?", "o": ["Cow", "Sheep", "Dog", "Cat"], "c": 1},
    ],
    2: [
        {"q": "Where are they going?", "s": "Man: Grab your popcorn. Woman: I hope the movie is good.", "o": ["Park", "Cinema", "School", "Mall"], "c": 1},
        {"q": "What time is it?", "s": "Girl: Hurry up, the bus leaves at 7:30! Boy: It's only 7:15, relax.", "o": ["7:00", "7:15", "7:30", "8:00"], "c": 1},
        {"q": "What does the man want?", "s": "Customer: I'd like a black coffee, no sugar please.", "o": ["Tea", "Coffee with sugar", "Black Coffee", "Milk"], "c": 2},
        {"q": "Why is Sarah happy?", "s": "Tom: Did you hear about Sarah? She got an A on her math test!", "o": ["She got an A", "She is on holiday", "She bought a car", "It is her birthday"], "c": 0},
        {"q": "Where is the cat?", "s": "Mom: Have you seen Fluffy? Kid: I think she's sleeping under the sofa.", "o": ["On the bed", "Under the sofa", "Outside", "In the kitchen"], "c": 1},
    ],
    3: [
        {"q": "What is the main topic?", "s": "Today we are discussing climate change. It affects weather patterns, sea levels, and agriculture globally.", "o": ["Politics", "Economy", "Climate Change", "Sports"], "c": 2},
        {"q": "What does the speaker suggest?", "s": "To improve your sleep, try to avoid screens for an hour before bed and keep your room cool.", "o": ["Watch TV", "Avoid screens", "Eat heavy food", "Exercise hard"], "c": 1},
        {"q": "What happened in 1969?", "s": "In 1969, a historic event occurred when Apollo 11 landed the first humans on the Moon.", "o": ["War started", "Moon Landing", "Internet invented", "Mars mission"], "c": 1},
        {"q": "Who is the monologue about?", "s": "She was a physicist and chemist who conducted pioneering research on radioactivity. She was Marie Curie.", "o": ["Albert Einstein", "Marie Curie", "Isaac Newton", "Tesla"], "c": 1},
        {"q": "What is the conclusion?", "s": "Therefore, while technology connects us, it is vital to disconnect occasionally to maintain mental health.", "o": ["Use more tech", "Stop using tech", "Balance is needed", "Tech is bad"], "c": 2},
    ]
}

MOCK_MATERIALS = {
    1: {
        "title": "Phonetics & Vocabulary",
        "content": "In Level 1, we focus on hearing the difference between similar sounds (like 'Ship' vs 'Sheep') and learning basic descriptive words. Adjectives describe nouns, like 'Happy', 'Big', or 'Red'.",
        "audioScript": "Welcome to Level 1. Today we focus on distinct sounds and adjectives. Listen carefully to the difference in vowel lengths.",
        "examples": [
            {"text": "Short 'i' sound: Sit", "audio": "Sit. Please sit down."},
            {"text": "Long 'e' sound: Seat", "audio": "Seat. Take a seat."},
            {"text": "Adjective: Brave", "audio": "The brave lion roared."}
        ]
    },
    2: {
        "title": "Conversations & Details",
        "content": "In Level 2, we listen to short dialogues. Focus on 'Who', 'Where', and 'When'. Pay attention to prepositions like 'in', 'on', 'at' to understand time and place.",
        "audioScript": "Level 2 is about connection. When people speak, they connect ideas. Listen for keywords that tell you the location or the time.",
        "examples": [
            {"text": "Preposition of Time", "audio": "I will see you AT 5 o'clock."},
            {"text": "Preposition of Place", "audio": "The keys are ON the table."},
            {"text": "Conversation flow", "audio": "Hi, how are you? I am fine, thanks."}
        ]
    },
    3: {
        "title": "Monologues & Inference",
        "content": "In Level 3, you will hear longer speeches. You need to understand the 'Main Idea' and 'Inference' (what is not directly said but implied). Take notes while listening.",
        "audioScript": "Level 3 covers academic listening. You will hear monologues. Try to summarize what you hear in one sentence.",
        "examples": [
            {"text": "Inference", "audio": "Look at those dark clouds and the wind is picking up. (Implies: It will rain)"},
            {"text": "Main Idea", "audio": "Recycling saves energy, reduces landfills, and protects wildlife. (Main idea: Benefits of recycling)"},
            {"text": "Signposting", "audio": "First, we will look at the problem. Secondly, the solution."}
        ]
    }
}

# --- SERVICE FUNCTIONS ---

def get_api_key():
    return os.environ.get("API_KEY", "")

def generate_questions(level, count=5, context=""):
    """
    Generates questions using Gemini or returns mock data if offline/no key.
    level: 1, 2, 3 or 'diagnostic'
    """
    api_key = get_api_key()
    
    if not api_key:
        print("Using Mock Data (No API Key)")
        time.sleep(0.5)
        return _get_mock_questions(level, count)

    try:
        client = genai.Client(api_key=api_key)
        
        prompt = ""
        if level == 'diagnostic':
            prompt = f"""Generate {count} mixed difficulty English listening questions for Grade 10 students. 
            Include phonetics, short dialogues, and monologues. 
            Format: JSON Array of objects with keys: id, type, audioScript, questionText, options (list of strings), correctAnswer (index integer), explanation."""
        else:
            focus_map = {
                1: "Phonetics and Vocabulary (Adjectives, Sounds)",
                2: "Short Dialogues, Prepositions, Phrases",
                3: "Long Monologues, Inference, Summarizing"
            }
            focus = focus_map.get(level, "General")
            prompt = f"""Generate {count} English listening questions for Grade 10, Level {level}.
            Focus: {focus}. Context: {context}.
            Format: JSON Array of objects with keys: id, type, audioScript, questionText, options (list of strings), correctAnswer (index integer), explanation."""

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema={
                    "type": "ARRAY",
                    "items": {
                        "type": "OBJECT",
                        "properties": {
                            "id": {"type": "STRING"},
                            "type": {"type": "STRING"},
                            "audioScript": {"type": "STRING"},
                            "questionText": {"type": "STRING"},
                            "options": {"type": "ARRAY", "items": {"type": "STRING"}},
                            "correctAnswer": {"type": "INTEGER"},
                            "explanation": {"type": "STRING"}
                        }
                    }
                }
            )
        )
        
        return json.loads(response.text)

    except Exception as e:
        print(f"Error calling Gemini: {e}")
        return _get_mock_questions(level, count)

def generate_material(level, topic=""):
    """
    Generates learning material using Gemini or mock.
    """
    api_key = get_api_key()
    
    if not api_key:
        time.sleep(0.5)
        return MOCK_MATERIALS.get(level, MOCK_MATERIALS[1])

    try:
        client = genai.Client(api_key=api_key)
        prompt = f"""Create a short, engaging English listening lesson for Grade 10 students.
        Level: {level}. Topic: {topic}.
        Structure: Title, Main Explanation, and 3 Short Examples with audio scripts.
        Format: JSON Object with keys: title, content (markdown), audioScript, examples (list of {{text, audio}})."""

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema={
                    "type": "OBJECT",
                    "properties": {
                        "title": {"type": "STRING"},
                        "content": {"type": "STRING"},
                        "audioScript": {"type": "STRING"},
                        "examples": {
                            "type": "ARRAY", 
                            "items": {
                                "type": "OBJECT",
                                "properties": {
                                    "text": {"type": "STRING"},
                                    "audio": {"type": "STRING"}
                                }
                            }
                        }
                    }
                }
            )
        )
        return json.loads(response.text)

    except Exception as e:
        print(f"Error calling Gemini: {e}")
        return MOCK_MATERIALS.get(level, MOCK_MATERIALS[1])

def _get_mock_questions(level, count):
    if level == 'diagnostic':
        pool = MOCK_POOL[1] + MOCK_POOL[2]
    else:
        pool = MOCK_POOL.get(level, MOCK_POOL[1])
    
    # Cycle through pool if count > len(pool)
    result = []
    for i in range(count):
        template = pool[i % len(pool)]
        result.append({
            "id": f"mock-{level}-{i}",
            "type": "multiple-choice",
            "audioScript": template["s"],
            "questionText": template["q"],
            "options": template["o"],
            "correctAnswer": template["c"],
            "explanation": "Offline mock content."
        })
    return result
