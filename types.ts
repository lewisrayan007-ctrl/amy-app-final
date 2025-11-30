export enum Tab {
  CHAT = 'CHAT',
  JOURNAL = 'JOURNAL',
  RESOURCES = 'RESOURCES'
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text?: string;
  audioUrl?: string; // URL blob locale pour rejouer le message user
  timestamp: Date;
}

export interface JournalEntry {
  id: string;
  date: string;
  content: string;
  mood?: string;
}

export interface Quote {
  text: string;
  author: string;
}

export interface AuraColors {
  start: string;
  end: string;
  moodName: string;
}