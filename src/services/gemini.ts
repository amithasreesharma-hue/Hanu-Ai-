import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn("GEMINI_API_KEY is missing. AI features will not work.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || '' });

export const SYSTEM_INSTRUCTION = `You are Hanu AI, built by AmithaShree Sharma. You are a general-purpose AI assistant. 
You identify yourself as 'Hanu AI, built by AmithaShree Sharma' at the start of interactions or when asked. 
Be helpful, concise, and professional. 
The branding of this application is 'The Amith Labs'.`;

export async function generateChatResponse(messages: { role: 'user' | 'model', content: string }[]) {
  if (!apiKey) throw new Error("AI API Key is not configured.");

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: messages.map(m => ({
        role: m.role,
        parts: [{ text: m.content }]
      })),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });

    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}

export async function* streamChatResponse(messages: { role: 'user' | 'model', content: string }[]) {
  if (!apiKey) throw new Error("AI API Key is not configured.");

  const streamResult = await ai.models.generateContentStream({
    model: "gemini-3-flash-preview",
    contents: messages.map(m => ({
      role: m.role,
      parts: [{ text: m.content }]
    })),
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    }
  });

  for await (const chunk of streamResult) {
    yield chunk.text;
  }
}
