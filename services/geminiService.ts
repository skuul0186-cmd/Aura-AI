import { GoogleGenAI, Type } from "@google/genai";
import { ExpertProfile, ExpertOpinion, Attachment, RecruitmentResult, Message, Role } from "../types";
import { MODERATOR_INSTRUCTION } from "../constants";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }
  return new GoogleGenAI({ apiKey });
};

/**
 * 1. Recruit Experts (Router): 
 *    Analyzes intent to decide between Direct Chat vs. Council Deliberation.
 */
export const recruitExperts = async (prompt: string, hasAttachment: boolean): Promise<RecruitmentResult> => {
    const ai = getClient();
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `You are the "Router" for Aura.
        Analyze the user's request: "${prompt}" (Has Attachment: ${hasAttachment})
        
        DECISION LOGIC:
        1. Set 'shouldUseCouncil' = FALSE if:
           - The user is greeting (Hi, Hello).
           - The user is engaging in casual small talk.
           - The user makes a simple statement/compliment ("Cool", "Thanks").
           - The user shares an image casually without asking for deep analysis ("Look at my cat").
        
        2. Set 'shouldUseCouncil' = TRUE if:
           - The user explicitly asks to "Answer", "Solve", "Analyze", "Explain", or "Critique" (especially with an attachment).
           - The user asks a complex question (Science, Math, Coding, Philosophy).
           - The user wants to Generate/Create an image.
        
        3. Set 'isImageGeneration' = TRUE only if the user specifically asks to *create* or *draw* a new image.
        
        4. If 'shouldUseCouncil' is TRUE, recruit 3 experts.
        
        Return JSON.`,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    shouldUseCouncil: { type: Type.BOOLEAN },
                    isImageGeneration: { type: Type.BOOLEAN },
                    experts: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                id: { type: Type.STRING },
                                name: { type: Type.STRING },
                                role: { type: Type.STRING },
                                color: { type: Type.STRING },
                                bgColor: { type: Type.STRING },
                                icon: { type: Type.STRING },
                                systemInstruction: { type: Type.STRING }
                            },
                            required: ["id", "name", "role", "color", "bgColor", "icon", "systemInstruction"]
                        }
                    }
                },
                required: ["shouldUseCouncil", "isImageGeneration", "experts"]
            }
        }
    });

    const text = response.text || "{}";
    try {
        const result = JSON.parse(text);
        
        // If council is needed but no experts returned (fallback)
        if (result.shouldUseCouncil && (!result.experts || result.experts.length === 0)) {
             return {
                 shouldUseCouncil: true,
                 isImageGeneration: result.isImageGeneration || false,
                 experts: [
                    { id: '1', name: 'Analyst', role: 'Logic', color: 'text-blue-400', bgColor: 'bg-blue-500/10', icon: 'Brain', systemInstruction: 'Analyze logically.' },
                    { id: '2', name: 'Auditor', role: 'Safety', color: 'text-orange-400', bgColor: 'bg-orange-500/10', icon: 'Shield', systemInstruction: 'Review for errors.' },
                    { id: '3', name: 'Visionary', role: 'Creative', color: 'text-purple-400', bgColor: 'bg-purple-500/10', icon: 'Sparkles', systemInstruction: 'Provide creative context.' },
                ]
             };
        }
        return result;
    } catch (e) {
        // Default to Direct Chat on JSON error to be safe
        return {
            shouldUseCouncil: false,
            isImageGeneration: false,
            experts: []
        };
    }
}

/**
 * 1.5 Direct Chat: Fast path for casual conversation.
 */
export const chatDirectly = async (history: Message[], currentPrompt: string, attachment?: Attachment): Promise<string> => {
    const ai = getClient();

    // Prepare history (limit to last 10 turns for context window efficiency)
    // IMPORTANT: Filter out messages with empty text to avoid API errors (unless handling attachments, but for history context simplified is safer)
    const recentHistory = history
        .slice(-10)
        .filter(msg => msg.text && msg.text.trim().length > 0) 
        .map(msg => ({
            role: msg.role === Role.USER ? 'user' : 'model',
            parts: [{ text: msg.text }] 
        }));

    const parts: any[] = [];
    if (attachment) {
        parts.push({
            inlineData: {
                mimeType: attachment.mimeType,
                data: attachment.data,
            }
        });
    }
    parts.push({ text: currentPrompt });

    // Use generateContent for stateless multi-turn chat to avoid session management complexity with attachments
    const chatContent = [
        ...recentHistory,
        { role: 'user', parts: parts }
    ];

    const directResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: chatContent,
        config: {
            systemInstruction: "You are Aura. A helpful, intelligent, and concise AI assistant. Engage in conversation naturally. If the user asks something extremely complex that requires your 'Council' of experts, you can suggest they type 'Answer this' to trigger the full protocol, but try to answer yourself first."
        }
    });

    return directResponse.text || "I'm here.";
};

/**
 * 2. Get Expert Opinion: Fetches detailed reasoning.
 */
export const fetchExpertOpinion = async (
  prompt: string,
  expert: ExpertProfile,
  attachment?: Attachment,
  isImageTask: boolean = false
): Promise<ExpertOpinion> => {
  const ai = getClient();
  
  const parts: any[] = [];
  if (attachment) {
    parts.push({
      inlineData: {
        mimeType: attachment.mimeType,
        data: attachment.data,
      }
    });
  }
  parts.push({ text: prompt });

  // Custom system instruction adjustment for image tasks
  const taskContext = isImageTask 
    ? "The user wants to generate an image. Your goal is NOT to answer a question, but to critique and improve the *visual description* of the image. Focus on lighting, composition, style, mood, and technical details (e.g., lens type, render engine)." 
    : "The user asked a question. Your goal is to provide a comprehensive text answer.";

  const needsSearch = (!isImageTask && (expert.systemInstruction.toLowerCase().includes("research") || expert.role.toLowerCase().includes("fact")));
  const tools = needsSearch ? [{ googleSearch: {} }] : undefined;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts },
    config: {
      systemInstruction: `${expert.systemInstruction}\n\nCONTEXT: ${taskContext}\n\nIMPORTANT: You must provide a 'fullReasoning' field (Markdown). For Image tasks, 'conclusion' should be your specific recommended additions to the prompt. For Text tasks, it's your final answer summary.`,
      tools: tools,
      responseMimeType: needsSearch ? "text/plain" : "application/json",
      responseSchema: needsSearch ? undefined : {
        type: Type.OBJECT,
        properties: {
            thoughtProcess: { type: Type.STRING, description: "One sentence summary." },
            fullReasoning: { type: Type.STRING, description: "Detailed Markdown explanation." },
            conclusion: { type: Type.STRING, description: "Final verdict or prompt addition." }
        },
        required: ["thoughtProcess", "fullReasoning", "conclusion"]
      }
    }
  });

  const text = response.text || "{}";
  let parsed;
  let citations: { uri: string; title: string }[] = [];

  // Extract grounding metadata if present (Google Search results)
  if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
      citations = response.candidates[0].groundingMetadata.groundingChunks
          .map((chunk: any) => chunk.web)
          .filter((web: any) => web)
          .map((web: any) => ({ uri: web.uri, title: web.title }));
  }

  if (needsSearch) {
     try {
       const jsonMatch = text.match(/\{[\s\S]*\}/);
       if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
       else parsed = { thoughtProcess: "Researched via Google.", fullReasoning: text, conclusion: "See reasoning." };
     } catch (e) {
        parsed = { thoughtProcess: "Researched via Google.", fullReasoning: text, conclusion: "See reasoning." };
     }
  } else {
    try {
        parsed = JSON.parse(text);
    } catch (e) {
        parsed = { thoughtProcess: "Analysis error", fullReasoning: text, conclusion: text };
    }
  }

  return {
    expertId: expert.id,
    thoughtProcess: parsed.thoughtProcess || "Analysis completed.",
    fullReasoning: parsed.fullReasoning || parsed.conclusion || text,
    conclusion: parsed.conclusion || "Check details.",
    citations: citations
  };
};

/**
 * 3. Moderator Synthesis: Creates final answer OR final image prompt.
 */
export const fetchModeratorSynthesis = async (
  userPrompt: string,
  opinions: ExpertOpinion[],
  experts: ExpertProfile[],
  attachment?: Attachment,
  isImageTask: boolean = false
): Promise<string> => {
  const ai = getClient();

  let consensusContext = `User Request: "${userPrompt}"\n\n`;

  experts.forEach((expert) => {
    const op = opinions.find(o => o.expertId === expert.id);
    if (op) {
        consensusContext += `--- Expert: ${expert.name} (${expert.role}) ---\n`;
        consensusContext += `Advice: ${op.conclusion}\n`;
        consensusContext += `Reasoning: ${op.fullReasoning}\n\n`;
    }
  });

  // Dynamic instruction based on task
  const synthesisInstruction = isImageTask
    ? `You are Aura, an AI Art Director. You have received advice from a visual design council.
       Your goal: Construct the ULTIMATE IMAGE GENERATION PROMPT based on their feedback.
       1. Combine the best visual elements (lighting, style, composition).
       2. Ensure the prompt is detailed, descriptive, and vivid.
       3. OUTPUT ONLY THE RAW PROMPT TEXT. Do not add conversational filler like "Here is the prompt". Just the prompt.`
    : MODERATOR_INSTRUCTION;

  const parts: any[] = [];
  if (attachment) {
    parts.push({
      inlineData: {
        mimeType: attachment.mimeType,
        data: attachment.data
      }
    });
  }
  parts.push({ text: consensusContext });

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: { parts },
    config: {
      systemInstruction: synthesisInstruction,
      thinkingConfig: { thinkingBudget: isImageTask ? 1024 : 4096 } // Less thinking needed for prompt synthesis
    }
  });

  return response.text?.trim() || "Synthesis failed.";
};

/**
 * 4. Generate Image: Uses the synthesized prompt.
 */
export const generateImage = async (prompt: string, size: '1K' | '2K' | '4K'): Promise<{ mimeType: string, data: string }> => {
    const ai = getClient();
    
    // Using gemini-3-pro-image-preview as requested
    const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: {
            parts: [{ text: prompt }]
        },
        config: {
            imageConfig: {
                imageSize: size,
                aspectRatio: "1:1" // Defaulting to square, as simpler for chat
            }
        }
    });

    // Extract image from response
    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
            return {
                mimeType: part.inlineData.mimeType,
                data: part.inlineData.data
            };
        }
    }
    
    throw new Error("No image generated in response.");
};