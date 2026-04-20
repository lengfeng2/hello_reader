export interface Book {
  id: string;
  title: string;
  author: string;
  format: 'epub' | 'pdf' | 'mobi';
  fileSize: number;
  coverImage?: string;
  progress: number;
  addedAt: Date;
  lastReadAt?: Date;
  totalPages: number;
  currentPage: number;
  fileData: string;
  fileName: string;
  fileType: string;
}

export interface Bookmark {
  id: string;
  bookId: string;
  page: number;
  chapter?: string;
  note?: string;
  createdAt: Date;
}

export interface Note {
  id: string;
  bookId: string;
  page: number;
  chapter?: string;
  text: string;
  highlightText?: string;
  highlightColor: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TranslatorConfig {
  provider: 'qwen' | 'minimax' | 'openai';
  apiKey: string;
  baseUrl?: string;
  model?: string;
}

export interface TranslationResult {
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
}

export interface Chapter {
  id: string;
  title: string;
  page: number;
  level: number;
}

export interface TOC {
  bookId: string;
  chapters: Chapter[];
}
