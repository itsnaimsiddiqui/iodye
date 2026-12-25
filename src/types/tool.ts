export type ToolCategory =
  | 'text'
  | 'utilities'
  | 'developer'
  | 'media'
  | 'security'
  | 'converters';

export type ToolAvailability = 'available' | 'planned' | 'deprecated';

export interface Tool {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: ToolCategory;
  route: string;
  keywords: string[];
  synonyms: string[];
  availability: ToolAvailability;
  icon: 'FileText' | 'QrCode' | 'Wrench' | 'Crop' | 'Image' | 'ArrowLeftRight' | 'Video' | 'Shapes' | 'PenTool' | 'Keyboard' | 'Briefcase';
  badge?: string;
  samplePrompts: string[];
  features: string[];
}

export interface MatchResult {
  tool: Tool;
  score: number;
  matchedTerms: string[];
  reason: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'iodye';
  text: string;
  timestamp: number;
  suggestedTools?: Tool[];
  isFallback?: boolean;
  unmatchedQuery?: string;
}
