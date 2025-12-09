export enum Role {
  USER = 'user',
  MODEL = 'model',
}

export interface Attachment {
  mimeType: string;
  data: string; // Base64
  fileName?: string;
}

export interface ExpertProfile {
  id: string;
  name: string;
  role: string;
  color: string; // Tailwind text color class
  bgColor: string; // Tailwind bg color class
  icon: string; // String identifier for the icon
  systemInstruction: string;
}

export interface ExpertOpinion {
  expertId: string;
  thoughtProcess: string; // Short summary
  fullReasoning: string;  // Detailed deep dive
  conclusion: string;
  citations?: { uri: string; title: string }[]; // Google Search sources
}

export interface Message {
  id: string;
  role: Role;
  text: string; // For image generation, this acts as the prompt description or caption
  timestamp: number;
  attachment?: Attachment;
  // If present, this message includes the council's deliberation data
  councilData?: {
    experts: ExpertProfile[]; // The specific experts used for this question
    opinions: ExpertOpinion[];
    consensusDuration: number;
  };
  isImageResult?: boolean; // Flag to indicate if this message contains a generated image
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
}

export interface RecruitmentResult {
  experts: ExpertProfile[];
  isImageGeneration: boolean;
  shouldUseCouncil: boolean;
}