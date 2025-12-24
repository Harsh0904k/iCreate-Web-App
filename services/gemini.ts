
import { GoogleGenAI, Type } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const verifyHardwareIdentity = async (base64Image: string, userDescription: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image,
          },
        },
        {
          text: `The user thinks this hardware component is: "${userDescription}". 
          Verify if they are correct. They don't need to be exact, but they should identify the main component (e.g., Arduino, Capacitor, Resistor, Breadboard, etc.).
          Respond in JSON format.`,
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isCorrect: { type: Type.BOOLEAN },
          feedback: { type: Type.STRING },
          actualComponentName: { type: Type.STRING }
        },
        required: ["isCorrect", "feedback", "actualComponentName"]
      },
    },
  });

  return JSON.parse(response.text);
};

export const getPuzzleHint = async (level: number, context: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `The student is stuck on level ${level} of an engineering puzzle. 
    Context: ${context}. 
    Provide a cryptic but helpful engineering-related hint. Keep it short (max 2 sentences).`,
  });
  return response.text;
};
