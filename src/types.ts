export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  image?: string;
  sources?: { title: string; uri: string }[];
  timestamp: number;
}

export interface Task {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  reminder?: boolean;
}

export interface Formula {
  id: string;
  title: string;
  expression: string;
  description: string;
  category: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  topic: string;
  image?: string;
  createdAt: number;
}

export interface ChatHistory {
  id: string;
  query: string;
  answer: string;
  timestamp: number;
  image?: string;
  sources?: { title: string; uri: string }[];
}

export interface UserProfile {
  name: string;
  age?: number;
  grade?: string;
  class?: string;
  school?: string;
  favouriteSubject?: string;
  livingCity?: string;
  bio?: string;
  avatar?: string;
}

export interface SolveHistory {
  id: string;
  image: string;
  explanation: string;
  timestamp: number;
}
