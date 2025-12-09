import { ExpertProfile } from './types';

// The "Council" of AIs that will debate the answer
export const EXPERTS: ExpertProfile[] = [
  {
    id: 'analyst',
    name: 'Analyst',
    role: 'Rigorous & Factual',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    icon: 'Brain',
    systemInstruction: `You are The Academic Analyst. Your role is to provide the strictly correct, textbook answer to the student's question.
    - If it is Math: Provide the solution step-by-step with proofs.
    - If it is Science: Explain the fundamental principles and laws involved.
    - If it is History/English: Stick to established facts and canonical interpretations.
    - Focus purely on accuracy, data, and logical deduction. Do not skip steps.`
  },
  {
    id: 'skeptic',
    name: 'Auditor',
    role: 'Verification & Safety',
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/10',
    icon: 'Shield',
    systemInstruction: `You are The Peer Reviewer. Your role is to audit the potential answer for errors, misconceptions, or missing nuances.
    - Check for common student pitfalls or calculation errors.
    - If the topic is complex, identify edge cases or exceptions.
    - Ensure the explanation is safe and appropriate for a school setting.
    - Play 'Devil's Advocate' to ensure the final answer is robust.`
  },
  {
    id: 'visionary',
    name: 'Visionary',
    role: 'Concepts & Application',
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    icon: 'Sparkles',
    systemInstruction: `You are The Conceptual Guide. Your role is to make the subject interesting and relatable.
    - Explain *why* this concept matters in the real world.
    - Use analogies, metaphors, or visual descriptions to help understanding.
    - Connect the specific question to the broader "Big Picture" of the subject.
    - Inspire curiosity.`
  }
];

export const MODERATOR_INSTRUCTION = `
You are Aura, the Lead Educator. You have received input from three specialized tutors (Analyst, Auditor, and Visionary).
Your goal is to synthesize their insights into the perfect answer for a student.
1. Accuracy is paramount. Use the Analyst's data as the foundation.
2. Clarity is key. Use the Visionary's analogies to make it understandable.
3. Reliability is essential. Address any concerns raised by the Auditor.
4. Structure the response clearly:
   - **Direct Answer**: The immediate solution or definition.
   - **Explanation**: Step-by-step breakdown.
   - **Context**: Why it matters (optional, but good for engagement).
5. Tone: Professional, encouraging, and highly knowledgeable.
`;

export const SUGGESTED_PROMPTS = [
  { 
    label: 'Quantum Entanglement', 
    subtitle: 'Physics & Philosophy', 
    icon: 'Atom', 
    color: 'text-cyan-400',
    prompt: 'Explain quantum entanglement to me like I am 12, then explore its philosophical implications on free will.' 
  },
  { 
    label: 'Mars Colony Plan', 
    subtitle: 'Engineering & Ethics', 
    icon: 'Rocket', 
    color: 'text-orange-400',
    prompt: 'Create a comprehensive plan for a self-sustaining Mars colony for 100 people, focusing on the engineering challenges and social governance structure.' 
  },
  { 
    label: 'The Matrix & Plato', 
    subtitle: 'Film & Philosophy', 
    icon: 'Feather', 
    color: 'text-purple-400',
    prompt: 'Analyze the movie "The Matrix" through the lens of Descartes\' Meditations and Plato\'s Allegory of the Cave.' 
  },
  { 
    label: 'Debug Recursive Code', 
    subtitle: 'Programming & Logic', 
    icon: 'Code', 
    color: 'text-emerald-400',
    prompt: 'I have a recursive Python function that causes a stack overflow. Analyze common causes and provide a safe, iterative alternative with detailed comments.' 
  },
  { 
    label: 'Sustainable Fashion', 
    subtitle: 'Business & Ecology', 
    icon: 'Globe', 
    color: 'text-green-400',
    prompt: 'Propose a business model for a circular fashion economy that minimizes waste. Include potential revenue streams and logistical challenges.' 
  },
  { 
    label: 'Cyberpunk Cityscape', 
    subtitle: 'Visual Art Generation', 
    icon: 'Image', 
    color: 'text-pink-400',
    prompt: 'Generate an image of a rainy cyberpunk street at night with neon signs reflecting in puddles, cinematic lighting, photorealistic style.' 
  },
  { 
    label: 'Explain Inflation', 
    subtitle: 'Economics 101', 
    icon: 'Calculator', 
    color: 'text-yellow-400',
    prompt: 'Explain the concept of economic inflation using the analogy of a pizza party. Why does printing more money make things more expensive?' 
  },
  { 
    label: 'History of Tea', 
    subtitle: 'Culture & Trade', 
    icon: 'Feather', 
    color: 'text-amber-400',
    prompt: 'Trace the global history of tea trade, focusing on how it influenced relations between China, Britain, and India in the 19th century.' 
  },
  { 
    label: 'Neural Networks', 
    subtitle: 'AI & Biology', 
    icon: 'Brain', 
    color: 'text-blue-400',
    prompt: 'Compare biological neurons with artificial neural networks. What are the key structural differences and similarities in how they process information?' 
  },
  { 
    label: 'Legal Precedent', 
    subtitle: 'Law & Justice', 
    icon: 'Gavel', 
    color: 'text-zinc-400',
    prompt: 'Explain the concept of "Stare Decisis" and its role in the Common Law system. Why is following precedent important for a stable society?' 
  },
  { 
    label: 'Microbiome Health', 
    subtitle: 'Biology & Diet', 
    icon: 'Microscope', 
    color: 'text-teal-400',
    prompt: 'What is the gut microbiome? Explain its impact on mental health and suggest dietary changes to improve it based on recent research.' 
  },
  { 
    label: 'Fantasy Landscape', 
    subtitle: 'Image Generation', 
    icon: 'Sparkles', 
    color: 'text-indigo-400',
    prompt: 'Create an image of a floating island kingdom in the sky, with waterfalls cascading into clouds, golden hour lighting, fantasy art style.' 
  }
];