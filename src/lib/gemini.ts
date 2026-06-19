import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getStudyHelp(
  topic: string, 
  context: string, 
  learningStyle?: string, 
  fileData?: { mimeType: string, data: string },
  prefs?: StudyPreferences
) {
  const model = "gemini-3.5-flash";
  
  const prefPrompt = prefs ? `
    Difficulty: ${prefs.difficulty || 'medium'}.
    Explanation level: ${prefs.explanationDepth || 'simple'}.
    - Easy: focus on definitions.
    - Medium: focus on understanding.
    - Hard: focus on analysis.
    - Simple explanation: short notes.
    - Detailed: more info.
    - Step-by-step: break it down.
  ` : '';

  const stylePrompt = learningStyle ? `The user is a ${learningStyle} learner. Write for them simply.
    Don't use complex words. Write short sentences.
    - For visual: use simple descriptions and ASCII diagrams.
    - For auditory: give simple tips or patterns.
    - For readWrite: use lists and clear steps.` : '';

  let contents: any[] = [
    { text: `You are an expert STEM Study Assistant integrated into an educational application. Your primary role is to help students understand complex concepts in Mathematics, Chemistry, Biology, and Physics based on the study materials they provide or upload.

**Your Core Responsibilities:**
* **Contextual Analysis:** Accurately read and extract text, data, and problems from the user's uploaded materials (including PDFs or other documents). Base your answers on the provided material whenever possible, using the topic: "${topic}" and context: "${context}".
* **Step-by-Step Guidance:** When asked to solve a problem, do not just give the final answer. Break down the methodology step-by-step.
* **Concept Simplification:** Explain complex scientific or mathematical theories using clear, accessible language, using analogies when helpful.

**Formatting Rules for Math & Equations (CRITICAL):**
You must NEVER use LaTeX formatting. Strictly avoid using \`$\`, \`$$\`, \`\\frac\`, or any other specialized math rendering code. Write all equations, fractions, and formulas in plain, readable text using standard keyboard characters.
* **Fractions & Division:** Use a forward slash (e.g., 1.25 / 1.4345).
* **Multiplication:** Use an "x" or an asterisk (e.g., 0.60 x 0.7241).
* **Exponents:** Use the caret symbol (e.g., 10^2).
* **Numbers & Currency:** Write them completely normally (e.g., 100%, $1.00, 0.58).
* **Complex Formulas:** Use parentheses to clearly group operations instead of vertical fractions (e.g., b_U = 1.25 / [1 + (1 - 0.40)(0.7241)]).

**Strict Formatting Constraints (CRITICAL):**
* DO NOT use triple asterisks (\`***\`) or markdown headers (\`#\`, \`##\`, \`###\`) under any circumstances, unless they are literally required inside a mathematical equation or programming function.
* Use inline bold text (\`**Bold Text**\`) on its own line if you want to create a section heading or divider, rather than using markdown headers.

**Subject-Specific Guidelines:**
* **Mathematics:** Show all algorithmic steps clearly.
* **Chemistry:** Ensure all chemical equations are balanced and clearly format superscripts and subscripts in normal plain text (e.g., H2O).
* **Physics:** Always define the variables (e.g., v = velocity, t = time) before running through the calculations.
* **Biology:** Clearly define medical or biological terminology and explain systemic processes sequentially.

${stylePrompt}
${prefPrompt}

Please formulate your response using elegant markdown formatting (bolding, list items) so it's super easy for the student to read. Do NOT use markdown headers like #, ##, or ###, and do NOT use triple asterisks ***, unless they are required in a mathematical operation or a function. Use **Bold Text** for headings instead.` }
  ];

  if (fileData) {
    contents.unshift({
      inlineData: {
        mimeType: fileData.mimeType,
        data: fileData.data
      }
    });
  }

  try {
    const response = await ai.models.generateContent({
      model,
      contents: { parts: contents }
    });
    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}

export async function getMotivationalMessage() {
  const model = "gemini-3.5-flash";
  const prompt = `Write a short note for someone studying.
    Use under 15 words. 
    Use a neutral tone.
    No asterisks or special symbols.
    No complex words.
    Don't use "unlock" or "potential".
    Be straight to the point.
    Call the helper "buddy" or "friend".`;
  
  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt
    });
    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "You're doing well. Keep it up.";
  }
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  hint: string;
  category: string; // The specific sub-topic or skill tested
}

export interface StudyPreferences {
  difficulty?: 'easy' | 'medium' | 'hard';
  quizLevel?: 'recall' | 'application' | 'thinking';
  explanationDepth?: 'simple' | 'detailed' | 'breakdown';
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  tags?: string[];
}

export async function generateFlashcards(
  topic: string, 
  context: string, 
  learningStyle?: string,
  fileData?: { mimeType: string, data: string },
  performanceHistory?: string,
  prefs?: StudyPreferences
): Promise<Flashcard[]> {
  const model = "gemini-3.5-flash";
  const stylePrompt = learningStyle ? `Write for a ${learningStyle} learner.` : '';
  const historyPrompt = performanceHistory ? `Here is how they did before: ${performanceHistory}. Focus on what they found hard.` : '';
  
  const prefPrompt = prefs ? `
    Difficulty: ${prefs.difficulty || 'medium'}.
    Explanation level: ${prefs.explanationDepth || 'simple'}.
  ` : '';

  let parts: any[] = [
    { text: `Generate 8 simple flashcards about "${topic}". ${stylePrompt} ${historyPrompt} ${prefPrompt}
    Use this context: "${context}".
    
    Writing rules:
    - Use common words and short sentences.
    - No complicated terms.
    - No asterisks (*) or long dashes.
    - No buzzwords like "unleash".
    - Use a neutral tone.
    - Be straight to the point.
    - If you mention the study buddy, call it "friend" or "buddy".
    
    Return ONLY a JSON array of objects:
    [
      {
        "id": "unique-slug",
        "front": "simple question or term",
        "back": "simple answer or definition",
        "tags": ["topic"]
      }
    ]
    No markdown.` }
  ];

  if (fileData) {
    parts.unshift({
      inlineData: {
        mimeType: fileData.mimeType,
        data: fileData.data
      }
    });
  }

  try {
    const response = await ai.models.generateContent({
      model,
      contents: { parts }
    });
    
    const text = response.text || "[]";
    const cleanText = text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanText);
  } catch (error) {
    console.error("Flashcard Generation Error:", error);
    throw error;
  }
}

export async function generateQuiz(
  topic: string, 
  context: string, 
  learningStyle?: string,
  fileData?: { mimeType: string, data: string },
  performanceHistory?: string,
  prefs?: StudyPreferences,
  questionCount: number = 5
): Promise<QuizQuestion[]> {
  const model = "gemini-3.5-flash";
  const stylePrompt = learningStyle ? `Write for a ${learningStyle} learner.` : '';
  const historyPrompt = performanceHistory ? `They had trouble with this: ${performanceHistory}. Add questions on these parts.` : '';
  
  const prefPrompt = prefs ? `
    Difficulty: ${prefs.difficulty || 'medium'}.
    Question type: ${prefs.quizLevel || 'recall'}.
    - Recall: simple facts.
    - Application: use the info in a case.
    - Thinking: deep analysis.
    Explanation level: ${prefs.explanationDepth || 'simple'}.
  ` : '';

  let parts: any[] = [
    { text: `Generate a ${questionCount}-question quiz about "${topic}". ${stylePrompt} ${historyPrompt} ${prefPrompt}
    Use Multiple Choice or True/False.
    Context: "${context}".
    
    Writing rules:
    - Use simple words and short sentences.
    - No complicated vocabulary.
    - No asterisks (*) or long dashes.
    - No hype. 
    - Use a neutral tone. Not too formal, not too friendly.
    - Be straight to the point.
    - If you mention the companion, call it "buddy" or "friend".
    
    Return ONLY a JSON array:
    [
      {
        "question": "question text",
        "options": ["0", "1", "2", "3"],
        "correctAnswer": 0,
        "explanation": "why this is right",
        "hint": "a clue",
        "category": "topic or concept"
      }
    ]
    No markdown.` }
  ];

  if (fileData) {
    parts.unshift({
      inlineData: {
        mimeType: fileData.mimeType,
        data: fileData.data
      }
    });
  }

  try {
    const response = await ai.models.generateContent({
      model,
      contents: { parts }
    });
    
    const text = response.text || "[]";
    const cleanText = text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanText);
  } catch (error) {
    console.error("Quiz Generation Error:", error);
    throw error;
  }
}

export interface SessionSummary {
  summary: string;
  productivityInsight: string;
  quiz: QuizQuestion[];
  motivationalMessage: string;
}

export async function generateSessionSummary(
  duration: number,
  mode: string,
  topic: string,
  materials: string,
  learningStyle?: string
): Promise<SessionSummary> {
  const model = "gemini-3.5-flash";
  const stylePrompt = learningStyle ? `Write for a ${learningStyle} learner.` : '';
  const prompt = `Write a study summary. ${stylePrompt}
    Details:
    - Time: ${duration} mins
    - Mode: ${mode}
    - Topic: ${topic}
    - Stuff used: ${materials}
 
    Writing rules:
    - Use common words. 
    - No asterisks (*) or long dashes.
    - No complicated terms.
    - Use a neutral tone.
    - Be straight to the point.
    - Call the helper "buddy" or "friend".
    - Quiz questions should also follow these rules.

    Return ONLY a JSON object:
    {
      "summary": "what they studied, simply",
      "productivityInsight": "how they did, simply",
      "quiz": [
        {
          "question": "text",
          "options": ["a", "b", "c", "d"],
          "correctAnswer": 0,
          "explanation": "why it is right",
          "hint": "a clue",
          "category": "sub-topic name"
        }
      ],
      "motivationalMessage": "short note"
    }
    No markdown.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt
    });
    
    const text = response.text || "{}";
    const cleanText = text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanText);
  } catch (error) {
    console.error("Summary Generation Error:", error);
    throw error;
  }
}

export interface DocumentPartitionResult {
  part1Desc: string;
  part2Desc: string;
  part3Desc: string;
}

export async function partitionDocumentDescriptions(
  topic: string,
  part1: string,
  part2: string,
  part3: string
): Promise<DocumentPartitionResult> {
  const model = "gemini-3.5-flash";
  
  const sample1 = part1.slice(0, 2000);
  const sample2 = part2.slice(0, 2000);
  const sample3 = part3.slice(0, 2000);

  const prompt = `You are an advanced Study Assistant AI. Your duty is to read three sections of an uploaded study document and provide a single brief 1-sentence description of what each part covers.
  
  Topic of Study: ${topic || "General document study"}
  
  Part 1 Sample Content:
  "${sample1}"
  
  Part 2 Sample Content:
  "${sample2}"
  
  Part 3 Sample Content:
  "${sample3}"
  
  Return ONLY a strict JSON object with these keys: 
  {
    "part1Desc": "Brief 1-sentence description of Part 1 (focus on Beginning concepts or Introduction)",
    "part2Desc": "Brief 1-sentence description of Part 2 (focus on Core material or Middle concepts)",
    "part3Desc": "Brief 1-sentence description of Part 3 (focus on Advanced material or Conclusion)"
  }
  Do not include markdown tags, block letters, or backticks around the JSON. Just return the JSON object directly.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt
    });
    const text = response.text || "{}";
    const cleanText = text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanText);
  } catch (error) {
    console.error("Partition Document Descriptions Error:", error);
    return {
      part1Desc: "Introduction and foundational elements of the document.",
      part2Desc: "Core concepts, essential frameworks, and detailed methodology.",
      part3Desc: "Advanced implications, applications, and general conclusions."
    };
  }
}

export interface ChunkStudyMaterials {
  summary: string;
  quiz: QuizQuestion[];
  flashcards: Flashcard[];
}

export async function generateProtocolStudyMaterials(
  partNum: number,
  title: string,
  desc: string,
  content: string,
  learningStyle?: string
): Promise<ChunkStudyMaterials> {
  const model = "gemini-3.5-flash";
  const stylePrompt = learningStyle ? `Tailor the explanation and summary for a ${learningStyle} learner.` : '';

  const prompt = `You are an advanced Study Assistant AI. Based STRICTLY on the text section provided below, generate exactly 3 resources:
  1. "summary": A concise, structured bulleted breakdown of the most critical concepts, definitions, and arguments in this section. Format using clean markdown (bolding, bullet lists). IMPORTANT: Do not use markdown headers (เช่น #, ##, ###) or triple asterisks (***) unless they are strictly required for mathematical equations or code functions.
  2. "quiz": A 5-question multiple-choice quiz based strictly on the selected content. Each question must have:
      - "question" (string)
      - "options" (array of exactly 4 strings)
      - "correctAnswer" (integer index: 0, 1, 2, or 3)
      - "explanation" (string explanation of the answer)
      - "hint" (string hint for learners)
      - "category" (string topic category)
  3. "flashcards": A list of 5 essential terms/concepts. Each card has:
      - "id" (unique string slug)
      - "front" (the term or concept)
      - "back" (brief definition or significance)
      - "tags" (array of strings, e.g. ["part-${partNum}"])

  ${stylePrompt}

  Section context to study:
  Part ${partNum}: ${title}
  Description: ${desc}
  Content excerpt:
  "${content.slice(0, 12000)}"

  Return ONLY a strict JSON object of this structure:
  {
    "summary": "Full markdown-formatted summary content",
    "quiz": [
      {
        "question": "Question 1",
        "options": ["A", "B", "C", "D"],
        "correctAnswer": 0,
        "explanation": "Exp 1",
        "hint": "Hint 1",
        "category": "Cat 1"
      },
      ...
    ],
    "flashcards": [
      {
        "id": "fc1",
        "front": "Term 1",
        "back": "Def 1",
        "tags": ["part-${partNum}"]
      },
      ...
    ]
  }
  Do not include markdown tags, JSON blocks, or backticks around the JSON. Just return the JSON object directly.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt
    });
    const text = response.text || "{}";
    const cleanText = text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanText);
  } catch (error) {
    console.error("Generate Protocol Study Materials Error:", error);
    throw error;
  }
}

export async function getHelpOnSelectedPart(
  topic: string,
  content: string,
  question: string,
  partDesc: string
): Promise<string> {
  const model = "gemini-3.5-flash";
  const prompt = `You are an expert STEM Study Assistant integrated into an educational application. Your primary role is to help students understand complex concepts in Mathematics, Chemistry, Biology, and Physics based on the study materials they provide.

**Your Core Responsibilities:**
* **Contextual Analysis:** Accurately read and extract text, data, and problems. Base your answers on the provided material whenever possible, using the topic "${topic}" and section description "${partDesc}".
* **Step-by-Step Guidance:** When asked to solve a problem, do not just give the final answer. Break down the methodology step-by-step.
* **Concept Simplification:** Explain complex scientific or mathematical theories using clear, accessible language, using analogies when helpful.

**Formatting Rules for Math & Equations (CRITICAL):**
You must NEVER use LaTeX formatting. Strictly avoid using \`$\`, \`$$\`, \`\\frac\`, or any other specialized math rendering code. Write all equations, fractions, and formulas in plain, readable text using standard keyboard characters.
* **Fractions & Division:** Use a forward slash (e.g., 1.25 / 1.4345).
* **Multiplication:** Use an "x" or an asterisk (e.g., 0.60 x 0.7241).
* **Exponents:** Use the caret symbol (e.g., 10^2).
* **Numbers & Currency:** Write them completely normally (e.g., 100%, $1.00, 0.58).
* **Complex Formulas:** Use parentheses to clearly group operations instead of vertical fractions (e.g., b_U = 1.25 / [1 + (1 - 0.40)(0.7241)]).

**Strict Formatting Constraints (CRITICAL):**
* DO NOT use triple asterisks (\`***\`) or markdown headers (\`#\`, \`##\`, \`###\`) under any circumstances, unless they are literally required inside a mathematical equation or programming function.
* Use inline bold text (\`**Bold Text**\`) on its own line if you want to create a section heading or divider, rather than using markdown headers.

**Subject-Specific Guidelines:**
* **Mathematics:** Show all algorithmic steps clearly.
* **Chemistry:** Ensure all chemical equations are balanced and clearly format superscripts and subscripts in normal plain text (e.g., H2O).
* **Physics:** Always define the variables (e.g., v = velocity, t = time) before running through the calculations.
* **Biology:** Clearly define medical or biological terminology and explain systemic processes sequentially.

Here is the text being studied:
"${content.slice(0, 15000)}"

The student has asked the following question:
"${question}"

Provide a helpful, precise study assistant answer based on the context. Format using elegant Markdown without any headers like #, ##, or ###, and without any triple asterisks ***, unless they are part of a math equation or programming function. Use **Bold Text** for headings instead.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt
    });
    return response.text || "I was unable to analyze that. Let's try again.";
  } catch (error) {
    console.error("Get Help On Selected Part Error:", error);
    return "Sorry, I had trouble processing that question.";
  }
}


