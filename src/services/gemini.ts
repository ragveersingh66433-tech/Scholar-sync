import { GoogleGenAI, GenerateContentResponse, Modality } from "@google/genai";

const API_KEY = process.env.GEMINI_API_KEY || "";
console.log("Gemini API Key length:", API_KEY?.length || 0);
if (!API_KEY) {
  console.warn("GEMINI_API_KEY is missing. Voice features will not work.");
}
const ai = new GoogleGenAI({ apiKey: API_KEY });

const SYSTEM_PROMPT = `You are ScholarSync Assistant, an elite educational AI designed to help students with academic tasks. 
Your primary goal is to provide accurate, up-to-date, and well-researched information.
Always use the Google Search tool for queries related to factual information, recent events, Wikipedia summaries, and complex academic topics.
Explain concepts clearly, provide examples, and structure responses with clean Markdown. 
If an image is provided, analyze it thoroughly as part of the context.`;

export async function solveProblem(base64Image: string, mimeType: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                data: base64Image.split(',')[1],
                mimeType: mimeType,
              },
            },
            {
              text: "You are an expert study assistant. Analyze this image. If it contains an academic problem (math, science, history, etc.), explain it step-by-step and provide the final answer. If it's not a problem, ask the user to provide a clear image of their doubt. Format your response in clean Markdown.",
            }
          ]
        }
      ]
    });

    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    throw new Error("Failed to solve problem. Please check your connection and try again.");
  }
}

export async function generateFlashcards(topic: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: `Generate 5 high-quality flashcards for the topic: "${topic}". 
      Return the output as a JSON array of objects with "question" and "answer" properties.
      Do not include any markdown formatting or extra text outside the JSON.` }]}],
      config: {
        responseMimeType: "application/json",
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Gemini Error:", error);
    return [];
  }
}

export async function* chatWithAIStream(
  history: { role: 'user' | 'model'; parts: { text: string }[] }[], 
  query: string,
  image?: { data: string; mimeType: string },
  assistantName: string = "ScholarSync Assistant"
) {
  try {
    const systemPrompt = `You are ${assistantName}, an elite educational AI designed to help students with academic tasks. 
Your primary goal is to provide accurate, up-to-date, and well-researched information.
Always use the Google Search tool for queries related to factual information, recent events, Wikipedia summaries, and complex academic topics.
Explain concepts clearly, provide examples, and structure responses with clean Markdown. 
If an image is provided, analyze it thoroughly as part of the context.`;

    const userParts: any[] = [{ text: query }];
    
    if (image) {
      userParts.unshift({
        inlineData: {
          data: image.data.split(',')[1],
          mimeType: image.mimeType,
        },
      });
    }

    const contents = [...history, { role: 'user', parts: userParts }];
    
    const responseStream = await ai.models.generateContentStream({
      model: "gemini-3-flash-preview",
      contents: contents,
      config: {
        systemInstruction: systemPrompt,
        tools: [{ googleSearch: {} }],
      }
    });

    for await (const chunk of responseStream) {
      const typedChunk = chunk as GenerateContentResponse;
      
      const sources = typedChunk.candidates?.[0]?.groundingMetadata?.groundingChunks
        ?.map((c: any) => ({
          title: c.web?.title || "Source",
          uri: c.web?.uri || "#",
        })) || [];

      yield {
        text: typedChunk.text || "",
        sources,
        isFinishing: false
      };
    }

    yield { text: "", sources: [], isFinishing: true };

  } catch (error) {
    console.error("Gemini Chat Error:", error);
    throw new Error("I'm having trouble connecting to the internet right now. Please try again later.");
  }
}

export function connectToLiveAI(callbacks: any, assistantName: string = "ScholarSync Assistant") {
  const systemPrompt = `You are ${assistantName}, a real-time voice-enabled educational AI. 
Provide concise, clear, and encouraging academic help.
Since this is a voice conversation, keep your responses relatively short and conversational.`;

  console.log("Connecting to Live AI with model: models/gemini-3.1-flash-live-preview");
  
  try {
    return ai.live.connect({
      model: "models/gemini-3.1-flash-live-preview",
      config: {
        systemInstruction: systemPrompt,
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
        },
      },
      callbacks
    });
  } catch (err) {
    console.error("Immediate error in ai.live.connect:", err);
    throw err;
  }
}
