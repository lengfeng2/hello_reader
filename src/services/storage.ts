import { Book, Bookmark, Note, TranslatorConfig, TOC } from '../types';

const STORAGE_KEYS = {
  BOOKS: 'hello_reader_books',
  BOOKMARKS: 'hello_reader_bookmarks',
  NOTES: 'hello_reader_notes',
  TRANSLATOR_CONFIG: 'hello_reader_translator_config',
  TOCS: 'hello_reader_tocs',
};

export const storageService = {
  // Books
  getBooks: (): Book[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.BOOKS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  saveBooks: (books: Book[]) => {
    localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books));
  },

  addBook: (book: Book) => {
    const books = storageService.getBooks();
    const exists = books.find(b => b.id === book.id);
    if (!exists) {
      books.push(book);
      storageService.saveBooks(books);
    }
  },

  updateBook: (book: Book) => {
    const books = storageService.getBooks();
    const index = books.findIndex(b => b.id === book.id);
    if (index !== -1) {
      books[index] = book;
      storageService.saveBooks(books);
    }
  },

  deleteBook: (bookId: string) => {
    const books = storageService.getBooks().filter(b => b.id !== bookId);
    storageService.saveBooks(books);
    storageService.deleteBookmarksByBook(bookId);
    storageService.deleteNotesByBook(bookId);
    storageService.deleteTOCByBook(bookId);
  },

  // Bookmarks
  getBookmarks: (): Bookmark[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      return data ? JSON.parse(data) : [];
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

  // Notes
  getNotes: (): Note[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.NOTES);
      return data ? JSON.parse(data) : [];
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

  // Translator Config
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

  // TOC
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
};
