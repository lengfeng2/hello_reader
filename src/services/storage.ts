import { Book, Bookmark, Note, TranslatorConfig, TOC } from '../types';
import { indexedDBService } from './indexedDB';

const STORAGE_KEYS = {
  BOOKS_METADATA: 'hello_reader_books_metadata',
  BOOKMARKS: 'hello_reader_bookmarks',
  NOTES: 'hello_reader_notes',
  TRANSLATOR_CONFIG: 'hello_reader_translator_config',
  TOCS: 'hello_reader_tocs',
};

// 辅助函数：将日期字符串转换为 Date 对象
const parseDateFields = <T>(obj: any, dateFields: string[]): T => {
  if (!obj) return obj;
  
  const parsed = { ...obj };
  dateFields.forEach(field => {
    if (parsed[field] && typeof parsed[field] === 'string') {
      parsed[field] = new Date(parsed[field]);
    }
  });
  
  return parsed as T;
};

export const storageService = {
  // Books - 使用 IndexedDB 存储文件，localStorage 存储元数据
  getBooks: async (): Promise<Book[]> => {
    try {
      // 优先从 IndexedDB 获取
      const indexedDBBooks = await indexedDBService.getAllBooks();
      if (indexedDBBooks.length > 0) {
        return indexedDBBooks.map(book => 
          parseDateFields<Book>(book, ['addedAt', 'lastReadAt'])
        );
      }

      // 尝试从 localStorage 获取元数据（向后兼容）
      const metadata = localStorage.getItem(STORAGE_KEYS.BOOKS_METADATA);
      if (metadata) {
        const books = JSON.parse(metadata);
        return books.map((book: any) => 
          parseDateFields<Book>(book, ['addedAt', 'lastReadAt'])
        );
      }

      return [];
    } catch (error) {
      console.error('Failed to get books:', error);
      return [];
    }
  },

  // 获取带文件的图书
  getBookWithFile: async (bookId: string): Promise<{ book: Book; file: File | null } | null> => {
    return indexedDBService.getBook(bookId);
  },

  // 添加图书（同步到 IndexedDB 和 localStorage 元数据）
  addBook: async (book: Book, file: File): Promise<void> => {
    // 保存到 IndexedDB（包含文件）
    await indexedDBService.saveBook(book, file);
    
    // 同时保存元数据到 localStorage（用于快速访问）
    const books = await storageService.getBooks();
    const exists = books.find(b => b.id === book.id);
    if (!exists) {
      const updatedBooks = [...books, book];
      localStorage.setItem(STORAGE_KEYS.BOOKS_METADATA, JSON.stringify(updatedBooks));
    }
  },

  // 更新图书元数据
  updateBook: async (book: Book): Promise<void> => {
    // 更新 IndexedDB 中的元数据（保留文件）
    await indexedDBService.updateBookMetadata(book);
    
    // 更新 localStorage 中的元数据
    const books = await storageService.getBooks();
    const index = books.findIndex(b => b.id === book.id);
    if (index !== -1) {
      books[index] = book;
      localStorage.setItem(STORAGE_KEYS.BOOKS_METADATA, JSON.stringify(books));
    }
  },

  // 删除图书
  deleteBook: async (bookId: string): Promise<void> => {
    // 从 IndexedDB 删除
    await indexedDBService.deleteBook(bookId);
    
    // 从 localStorage 删除元数据
    const books = await storageService.getBooks();
    const updatedBooks = books.filter(b => b.id !== bookId);
    localStorage.setItem(STORAGE_KEYS.BOOKS_METADATA, JSON.stringify(updatedBooks));
    
    // 删除相关数据
    storageService.deleteBookmarksByBook(bookId);
    storageService.deleteNotesByBook(bookId);
    storageService.deleteTOCByBook(bookId);
  },

  // 同步元数据（用于初始化时）
  syncMetadata: async (): Promise<void> => {
    const indexedDBBooks = await indexedDBService.getAllBooks();
    localStorage.setItem(STORAGE_KEYS.BOOKS_METADATA, JSON.stringify(indexedDBBooks));
  },

  // Bookmarks - 继续使用 localStorage
  getBookmarks: (): Bookmark[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      if (!data) return [];
      
      const bookmarks = JSON.parse(data);
      return bookmarks.map((bookmark: any) => 
        parseDateFields<Bookmark>(bookmark, ['createdAt'])
      );
    } catch {
      return [];
    }
  },

  getBookmarksByBook: (bookId: string): Bookmark[] => {
    return storageService.getBookmarks().filter(b => b.bookId === bookId);
  },

  saveBookmarks: (bookmarks: Bookmark[]) => {
    localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(bookmarks));
  },

  addBookmark: (bookmark: Bookmark) => {
    const bookmarks = storageService.getBookmarks();
    bookmarks.push(bookmark);
    storageService.saveBookmarks(bookmarks);
  },

  deleteBookmark: (bookmarkId: string) => {
    const bookmarks = storageService.getBookmarks().filter(b => b.id !== bookmarkId);
    storageService.saveBookmarks(bookmarks);
  },

  deleteBookmarksByBook: (bookId: string) => {
    const bookmarks = storageService.getBookmarks().filter(b => b.bookId !== bookId);
    storageService.saveBookmarks(bookmarks);
  },

  // Notes - 继续使用 localStorage
  getNotes: (): Note[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.NOTES);
      if (!data) return [];
      
      const notes = JSON.parse(data);
      return notes.map((note: any) => 
        parseDateFields<Note>(note, ['createdAt', 'updatedAt'])
      );
    } catch {
      return [];
    }
  },

  getNotesByBook: (bookId: string): Note[] => {
    return storageService.getNotes().filter(n => n.bookId === bookId);
  },

  saveNotes: (notes: Note[]) => {
    localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
  },

  addNote: (note: Note) => {
    const notes = storageService.getNotes();
    notes.push(note);
    storageService.saveNotes(notes);
  },

  updateNote: (note: Note) => {
    const notes = storageService.getNotes();
    const index = notes.findIndex(n => n.id === note.id);
    if (index !== -1) {
      notes[index] = note;
      storageService.saveNotes(notes);
    }
  },

  deleteNote: (noteId: string) => {
    const notes = storageService.getNotes().filter(n => n.id !== noteId);
    storageService.saveNotes(notes);
  },

  deleteNotesByBook: (bookId: string) => {
    const notes = storageService.getNotes().filter(n => n.bookId !== bookId);
    storageService.saveNotes(notes);
  },

  // Translator Config - 继续使用 localStorage
  getTranslatorConfig: (): TranslatorConfig | null => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TRANSLATOR_CONFIG);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  saveTranslatorConfig: (config: TranslatorConfig) => {
    localStorage.setItem(STORAGE_KEYS.TRANSLATOR_CONFIG, JSON.stringify(config));
  },

  // TOC - 继续使用 localStorage
  getTOCByBook: (bookId: string): TOC | null => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TOCS);
      const tocs: Record<string, TOC> = data ? JSON.parse(data) : {};
      return tocs[bookId] || null;
    } catch {
      return null;
    }
  },

  saveTOC: (toc: TOC) => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TOCS);
      const tocs: Record<string, TOC> = data ? JSON.parse(data) : {};
      tocs[toc.bookId] = toc;
      localStorage.setItem(STORAGE_KEYS.TOCS, JSON.stringify(tocs));
    } catch {
      // ignore
    }
  },

  deleteTOCByBook: (bookId: string) => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TOCS);
      const tocs: Record<string, TOC> = data ? JSON.parse(data) : {};
      delete tocs[bookId];
      localStorage.setItem(STORAGE_KEYS.TOCS, JSON.stringify(tocs));
    } catch {
      // ignore
    }
  },

  // 检查存储容量
  getStorageInfo: async (): Promise<{ usage: number; quota: number; usageMB: string; quotaMB: string }> => {
    const info = await indexedDBService.getStorageInfo();
    return {
      usage: info.usage,
      quota: info.quota,
      usageMB: (info.usage / (1024 * 1024)).toFixed(2),
      quotaMB: (info.quota / (1024 * 1024)).toFixed(2),
    };
  },

  // 格式化文件大小显示
  formatFileSize: (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  },
};
