import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Book, Bookmark, Note, TranslatorConfig, TOC } from '../types';
import { storageService } from '../services/storage';

interface AppContextType {
  books: Book[];
  currentBook: Book | null;
  bookmarks: Bookmark[];
  notes: Note[];
  translatorConfig: TranslatorConfig | null;
  tocs: Record<string, TOC>;
  isReading: boolean;
  isSidebarOpen: boolean;
  sidebarTab: 'toc' | 'bookmarks' | 'notes';
  isSettingsOpen: boolean;
  isTranslationOpen: boolean;
  selectedText: string;
  translationResult: string | null;
  isTranslating: boolean;
  fontSize: number;
  fontFamily: string;
  backgroundColor: string;
  textColor: string;
  addBook: (book: Book) => void;
  updateBook: (book: Book) => void;
  deleteBook: (bookId: string) => void;
  setCurrentBook: (book: Book | null) => void;
  addBookmark: (bookmark: Bookmark) => void;
  deleteBookmark: (bookmarkId: string) => void;
  addNote: (note: Note) => void;
  updateNote: (note: Note) => void;
  deleteNote: (noteId: string) => void;
  saveTranslatorConfig: (config: TranslatorConfig) => void;
  saveTOC: (toc: TOC) => void;
  toggleSidebar: () => void;
  setSidebarTab: (tab: 'toc' | 'bookmarks' | 'notes') => void;
  toggleSettings: () => void;
  setIsReading: (isReading: boolean) => void;
  setSelectedText: (text: string) => void;
  translateSelectedText: (text: string) => Promise<void>;
  closeTranslation: () => void;
  setFontSize: (size: number) => void;
  setFontFamily: (family: string) => void;
  setBackgroundColor: (color: string) => void;
  setTextColor: (color: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [books, setBooks] = useState<Book[]>([]);
  const [currentBook, setCurrentBook] = useState<Book | null>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [translatorConfig, setTranslatorConfig] = useState<TranslatorConfig | null>(null);
  const [tocs, setTocs] = useState<Record<string, TOC>>({});
  const [isReading, setIsReading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<'toc' | 'bookmarks' | 'notes'>('toc');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isTranslationOpen, setIsTranslationOpen] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [translationResult, setTranslationResult] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  
  // 阅读设置
  const [fontSize, setFontSizeState] = useState<number>(18);
  const [fontFamily, setFontFamilyState] = useState<string>('serif');
  const [backgroundColor, setBackgroundColorState] = useState<string>('#F5F5DC');
  const [textColor, setTextColorState] = useState<string>('#333333');

  // 初始化数据
  useEffect(() => {
    const storedBooks = storageService.getBooks();
    const storedBookmarks = storageService.getBookmarks();
    const storedNotes = storageService.getNotes();
    const storedConfig = storageService.getTranslatorConfig();

    setBooks(storedBooks);
    setBookmarks(storedBookmarks);
    setNotes(storedNotes);
    setTranslatorConfig(storedConfig);
  }, []);

  const addBook = (book: Book) => {
    storageService.addBook(book);
    setBooks(prev => [...prev, book]);
  };

  const updateBook = (book: Book) => {
    storageService.updateBook(book);
    setBooks(prev => prev.map(b => b.id === book.id ? book : b));
    if (currentBook?.id === book.id) {
      setCurrentBook(book);
    }
  };

  const deleteBook = (bookId: string) => {
    storageService.deleteBook(bookId);
    setBooks(prev => prev.filter(b => b.id !== bookId));
    if (currentBook?.id === bookId) {
      setCurrentBook(null);
      setIsReading(false);
    }
  };

  const addBookmark = (bookmark: Bookmark) => {
    storageService.addBookmark(bookmark);
    setBookmarks(prev => [...prev, bookmark]);
  };

  const deleteBookmark = (bookmarkId: string) => {
    storageService.deleteBookmark(bookmarkId);
    setBookmarks(prev => prev.filter(b => b.id !== bookmarkId));
  };

  const addNote = (note: Note) => {
    storageService.addNote(note);
    setNotes(prev => [...prev, note]);
  };

  const updateNote = (note: Note) => {
    storageService.updateNote(note);
    setNotes(prev => prev.map(n => n.id === note.id ? note : n));
  };

  const deleteNote = (noteId: string) => {
    storageService.deleteNote(noteId);
    setNotes(prev => prev.filter(n => n.id !== noteId));
  };

  const saveTranslatorConfig = (config: TranslatorConfig) => {
    storageService.saveTranslatorConfig(config);
    setTranslatorConfig(config);
  };

  const saveTOC = (toc: TOC) => {
    storageService.saveTOC(toc);
    setTocs(prev => ({ ...prev, [toc.bookId]: toc }));
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(prev => !prev);
  };

  const toggleSettings = () => {
    setIsSettingsOpen(prev => !prev);
  };

  const translateSelectedText = async (text: string) => {
    if (!translatorConfig?.apiKey) {
      setTranslationResult('请先在设置中配置翻译 API 密钥');
      setIsTranslationOpen(true);
      return;
    }

    setIsTranslating(true);
    setSelectedText(text);
    setTranslationResult(null);
    setIsTranslationOpen(true);

    try {
      // 这里需要导入 translationService，但为了避免循环依赖，我们直接在这里使用
      const { translationService } = await import('../services/translation');
      const result = await translationService.translate(text, translatorConfig);
      setTranslationResult(result.translatedText);
    } catch (error) {
      setTranslationResult(`翻译失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setIsTranslating(false);
    }
  };

  const closeTranslation = () => {
    setIsTranslationOpen(false);
    setSelectedText('');
    setTranslationResult(null);
  };

  const setFontSize = (size: number) => {
    setFontSizeState(size);
    localStorage.setItem('reader_fontSize', String(size));
  };

  const setFontFamily = (family: string) => {
    setFontFamilyState(family);
    localStorage.setItem('reader_fontFamily', family);
  };

  const setBackgroundColor = (color: string) => {
    setBackgroundColorState(color);
    localStorage.setItem('reader_backgroundColor', color);
  };

  const setTextColor = (color: string) => {
    setTextColorState(color);
    localStorage.setItem('reader_textColor', color);
  };

  // 加载保存的阅读设置
  useEffect(() => {
    const savedFontSize = localStorage.getItem('reader_fontSize');
    const savedFontFamily = localStorage.getItem('reader_fontFamily');
    const savedBackgroundColor = localStorage.getItem('reader_backgroundColor');
    const savedTextColor = localStorage.getItem('reader_textColor');

    if (savedFontSize) setFontSizeState(parseInt(savedFontSize));
    if (savedFontFamily) setFontFamilyState(savedFontFamily);
    if (savedBackgroundColor) setBackgroundColorState(savedBackgroundColor);
    if (savedTextColor) setTextColorState(savedTextColor);
  }, []);

  const value: AppContextType = {
    books,
    currentBook,
    bookmarks,
    notes,
    translatorConfig,
    tocs,
    isReading,
    isSidebarOpen,
    sidebarTab,
    isSettingsOpen,
    isTranslationOpen,
    selectedText,
    translationResult,
    isTranslating,
    fontSize,
    fontFamily,
    backgroundColor,
    textColor,
    addBook,
    updateBook,
    deleteBook,
    setCurrentBook,
    addBookmark,
    deleteBookmark,
    addNote,
    updateNote,
    deleteNote,
    saveTranslatorConfig,
    saveTOC,
    toggleSidebar,
    setSidebarTab,
    toggleSettings,
    setIsReading,
    setSelectedText,
    translateSelectedText,
    closeTranslation,
    setFontSize,
    setFontFamily,
    setBackgroundColor,
    setTextColor,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
