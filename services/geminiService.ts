import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Question, Topic, CustomContent } from "../types";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY not found in environment");
  }
  return new GoogleGenAI({ apiKey });
};

// Expanded Curriculum Data to ensure depth and variety
const CURRICULUM: Record<string, string[]> = {
  [Topic.ML]: [
    "Training Data (Good vs Bad Examples)",
    "Testing Data (Checking if it works)",
    "Labels (Supervised Learning)",
    "Features (What the computer sees)",
    "Patterns (Unsupervised Learning)",
    "Reinforcement Learning (Learning from mistakes)",
    "Bias (Unfair computer brains)",
    "Classification (Sorting things)",
    "Regression (Guessing numbers)",
    "Computer Vision (How computers see)",
    "Object Detection (Finding things in pictures)",
    "Speech Recognition (Listening)",
    "Decision Trees (Yes/No questions)",
    "Neural Networks (Layers of thinking)",
    "Overfitting (Memorizing instead of learning)",
    "Dataset Quality (Garbage in, Garbage out)",
    "Sentiment Analysis (Happy or Sad text)",
    "Recommendation Systems (Why YouTube knows you)",
    "Deep Learning (Very smart brains)",
    "Turing Test (Can computers trick humans?)"
  ],
  [Topic.AI]: [
    "Weak AI (Siri) vs Strong AI (Sci-Fi)",
    "Sensors (How robots feel)",
    "Actuators (How robots move)",
    "Perception (Understanding the world)",
    "Natural Language Processing (Talking)",
    "Chatbots (How they work)",
    "Generative AI (Making new art/text)",
    "Ethics (Is this robot nice?)",
    "Automation (Robots doing chores)",
    "Smart Homes (IoT)",
    "Self-Driving Cars (Lidar and Cameras)",
    "Facial Recognition",
    "AI in Medicine (Helping doctors)",
    "Robotics (Hardware + Software)",
    "Logic (If this, then that)",
    "Search Algorithms (Finding the path)",
    "Knowledge Graphs (Connecting ideas)",
    "Deepfakes (Fake videos)",
    "Human-AI Collaboration",
    "The Future of Work with AI"
  ],
  [Topic.SCRATCH]: [
    "Motion: X and Y Coordinates",
    "Motion: Direction and Rotation",
    "Looks: Costumes and Animation",
    "Looks: Speech Bubbles",
    "Sound: Pitch and Volume",
    "Events: Broadcasting Messages",
    "Events: Key Presses",
    "Control: Loops (Repeat, Forever)",
    "Control: Conditionals (If-Then-Else)",
    "Control: Wait until",
    "Sensing: Touching Color",
    "Sensing: Distance to Mouse",
    "Sensing: User Input (Ask and Wait)",
    "Operators: Math (+, -, *, /)",
    "Operators: Random Numbers",
    "Operators: Logic (AND, OR, NOT)",
    "Variables: Scores and Lives",
    "Variables: Cloud Variables",
    "My Blocks (Functions/Procedures)",
    "Extensions (Pen, Text to Speech)"
  ],
  [Topic.SCRATCHJR]: [
    "Trigger: Green Flag",
    "Trigger: Tap on Character",
    "Trigger: Bump (Collision)",
    "Trigger: Send/Receive Message",
    "Motion: Grid Steps",
    "Motion: Turn Right/Left",
    "Motion: Hop and Go Home",
    "Looks: Grow and Shrink",
    "Looks: Show and Hide",
    "Looks: Say Bubble",
    "Sound: Pop and Record",
    "Control: Wait",
    "Control: Stop",
    "Control: Speed (Orange)",
    "End Blocks: Repeat Forever",
    "End Blocks: Go to Page",
    "Paint Editor: Editing Characters",
    "Backgrounds: Setting the Scene",
    "Pages: Making a Story",
    "Debugging: Why didn't it move?"
  ],
  [Topic.ALGO]: [
    "Sequencing: Step-by-step order",
    "Decomposition: Breaking big problems down",
    "Pattern Recognition: Spotting similarities",
    "Abstraction: Ignoring unnecessary details",
    "Debugging: Finding and fixing errors",
    "Loops: Iteration and Efficiency",
    "Conditionals: Making decisions",
    "Inputs and Outputs",
    "Variables: Storing information",
    "Functions: Reusable code",
    "Sorting: Bubble Sort (Simple)",
    "Searching: Linear vs Binary Search",
    "Flowcharts: Visualizing code",
    "Pseudocode: Writing code in English",
    "Parallelism: Doing things at the same time",
    "Events: When something happens",
    "Data Types: Numbers vs Text",
    "Booleans: True or False",
    "Optimization: Making it faster",
    "Binary Code: 0s and 1s"
  ]
};

export const generateQuizQuestion = async (
  topic: Topic,
  difficulty: number,
  customContent?: CustomContent
): Promise<Question> => {
  const ai = getClient();
  
  const difficultyGuide = 
    difficulty <= 2 ? "Grade 1-2. Use simple analogies. Focus on 'What is this?' or simple scenarios." :
    difficulty <= 4 ? "Grade 3-4. Focus on 'How does this work?' or 'What happens next?'. specific block behaviors." :
    "Grade 5-6. Focus on 'Why did this fail?' (Debugging), 'What is the best way?', or complex logic application.";

  let prompt = "";
  let requestContents: any = {};

  if (topic === Topic.CUSTOM && customContent) {
    // Handle Custom File Analysis with Deep Curriculum Understanding
    prompt = `
      Act as a Senior Educational Technologist and Curriculum Developer for Grade 1-6 students.
      
      CONTEXT: A student has uploaded a worksheet or study material.
      OBJECTIVE: Create a quiz question that tests **Deep Understanding** and **Application**, not just shallow observation.
      
      DIFFICULTY: Level ${difficulty}/6 (${difficultyGuide})
      
      STRICT RULES FOR QUESTION GENERATION:
      1. **NO SHALLOW OBSERVATION**: Do not ask "What color is the block?" or "What is the title of the page?".
      2. **FOCUS ON MECHANICS**: analyzing code blocks, math rules, or scientific processes.
      3. **SIMULATION & PREDICTION**:
         - "If I press the green flag, what will happen?"
         - "If I change this number to 10, how does the output change?"
         - "Which block is missing to make the character jump?"
      4. **MATH/SCIENCE APPLICATION**:
         - "Using the rule shown in the diagram, solve for X."
         - "Why does the plant in the picture need sunlight?" (Inference)
      
      OUTPUT FORMAT:
      - **Question**: A clear, scenario-based challenge.
      - **Options**: 4 distinct choices.
      - **Explanation**: Explain the *reasoning* (the "Why"). **IMPORTANT:** The explanation must be NEUTRAL and FACTUAL. **DO NOT** start with "Correct!", "You got it!", or "Great job!". Just explain the concept directly.
      
      Return JSON:
      {
        "questionText": "Scenario-based question...",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correctIndex": 0-3 (integer),
        "explanation": "Detailed educational feedback (No 'Correct!' prefix)."
      }
    `;

    requestContents = {
      contents: [
        {
          inlineData: {
            mimeType: customContent.mimeType,
            data: customContent.data
          }
        },
        { text: prompt }
      ]
    };

  } else {
    // Standard Topic Logic
    const subTopics = CURRICULUM[topic] || CURRICULUM[Topic.ML];
    const randomIndex = Math.floor(Math.random() * subTopics.length);
    const randomConcept = subTopics[randomIndex];

    prompt = `
      Act as an expert Computer Science teacher for Grade 1-6 students.
      Create a multiple-choice quiz question about: "${topic}".
      
      TARGET CONCEPT: "${randomConcept}"
      DIFFICULTY: Level ${difficulty}/6 (${difficultyGuide})
      
      INSTRUCTIONS:
      1. DO NOT ask a generic definition question like "What is ML?".
      2. Create a SCENARIO or PUZZLE.
         - Good: "You want to train a robot to recognize apples. What pictures should you show it?"
         - Bad: "What is training data?"
      3. For Coding topics (Scratch/Algo), provide a small logic puzzle in text description. e.g. "If the cat moves 10 steps then turns 180 degrees..."
      4. The "explanation" must be PURELY FACTUAL and EDUCATIONAL. 
         - **DO NOT** use phrases like "Correct!", "You got it!", "Great job!", or "That is right!".
         - Just explain the concept so it makes sense regardless of whether the student answered right or wrong.
      5. Make the options distinct but plausible.
      
      Return JSON:
      {
        "questionText": "The actual question string",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correctIndex": 0-3 (integer),
        "explanation": "Friendly explanation text (No 'Correct!' prefix)."
      }
    `;

    requestContents = { contents: prompt };
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    ...requestContents,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questionText: { type: Type.STRING },
          options: { 
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          correctIndex: { type: Type.INTEGER },
          explanation: { type: Type.STRING },
        },
        required: ["questionText", "options", "correctIndex", "explanation"],
      },
    },
  });

  if (!response.text) {
    throw new Error("No response from Gemini");
  }

  const data = JSON.parse(response.text);
  return {
    ...data,
    difficultyLevel: difficulty,
  };
};

export const generateSpeech = async (text: string): Promise<string> => {
  const ai = getClient();
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Puck' }, 
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  
  if (!base64Audio) {
    throw new Error("No audio data received from Gemini TTS");
  }

  return base64Audio; 
};