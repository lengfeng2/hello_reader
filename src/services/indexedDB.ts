import { Book } from '../types';

const DB_NAME = 'HelloReaderDB';
const DB_VERSION = 1;
const STORE_NAME = 'books';

interface BookRecord {
  id: string;
  data: Book;
  fileBlob?: Blob;
}

// 打开 IndexedDB 数据库
const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      // 创建图书存储对象
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
};

// 保存图书到 IndexedDB
export const indexedDBService = {
  // 保存图书（包括文件数据）
  saveBook: async (book: Book, file?: File): Promise<void> => {
    const db = await openDB();
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      const record: BookRecord = {
        id: book.id,
        data: book,
        fileBlob: file,
      };

      const request = store.put(record);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);

      transaction.oncomplete = () => db.close();
    });
  },

  // 获取所有图书
  getAllBooks: async (): Promise<Book[]> => {
    try {
      const db = await openDB();
      
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
          const records = request.result as BookRecord[];
          const books = records.map(record => record.data);
          db.close();
          resolve(books);
        };

        request.onerror = () => {
          db.close();
          reject(request.error);
        };
      });
    } catch (error) {
      console.error('Failed to get books from IndexedDB:', error);
      return [];
    }
  },

  // 获取单个图书（包括文件）
  getBook: async (bookId: string): Promise<{ book: Book; file: File | null } | null> => {
    try {
      const db = await openDB();
      
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(bookId);

        request.onsuccess = () => {
          const record = request.result as BookRecord | undefined;
          db.close();
          
          if (record) {
            let file: File | null = null;
            if (record.fileBlob) {
              // 从 Blob 重建 File 对象
              file = new File(
                [record.fileBlob], 
                record.data.fileName, 
                { type: record.data.fileType }
              );
            }
            resolve({ book: record.data, file });
          } else {
            resolve(null);
          }
        };

        request.onerror = () => {
          db.close();
          reject(request.error);
        };
      });
    } catch (error) {
      console.error('Failed to get book from IndexedDB:', error);
      return null;
    }
  },

  // 删除图书
  deleteBook: async (bookId: string): Promise<void> => {
    try {
      const db = await openDB();
      
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(bookId);

        request.onsuccess = () => {
          db.close();
          resolve();
        };

        request.onerror = () => {
          db.close();
          reject(request.error);
        };
      });
    } catch (error) {
      console.error('Failed to delete book from IndexedDB:', error);
    }
  },

  // 更新图书元数据（不包括文件）
  updateBookMetadata: async (book: Book): Promise<void> => {
    // 获取现有记录，保留文件数据
    const existingRecord = await indexedDBService.getBook(book.id);
    if (existingRecord) {
      await indexedDBService.saveBook(book, existingRecord.file || undefined);
    }
  },

  // 检查 IndexedDB 是否可用
  isAvailable: (): boolean => {
    return 'indexedDB' in window;
  },

  // 估算存储使用情况
  getStorageInfo: async (): Promise<{ usage: number; quota: number }> => {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      try {
        const estimate = await navigator.storage.estimate();
        return {
          usage: estimate.usage || 0,
          quota: estimate.quota || 0,
        };
      } catch (error) {
        console.error('Failed to get storage info:', error);
      }
    }
    return { usage: 0, quota: 0 };
  },
};
