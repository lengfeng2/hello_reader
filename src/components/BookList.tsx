import React, { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Book, FileText, Upload, Trash2, BookOpen, Settings } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { Book as BookType } from '../types';
import { SettingsPanel } from './SettingsPanel';

// 将 File 转换为 Base64 字符串
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // 去掉 data:application/...;base64, 前缀
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// 从 Base64 创建 File 对象
export const base64ToFile = (base64: string, fileName: string, fileType: string): File => {
  const byteString = atob(base64);
  const byteNumbers = new Array(byteString.length);
  for (let i = 0; i < byteString.length; i++) {
    byteNumbers[i] = byteString.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: fileType });
  return new File([blob], fileName, { type: fileType });
};

export const BookList: React.FC = () => {
  const { 
    books, 
    addBook, 
    deleteBook, 
    setCurrentBook, 
    setIsReading,
    isSettingsOpen,
    toggleSettings,
  } = useAppContext();
  const [dragOver, setDragOver] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleFileSelect = async (files: FileList) => {
    setIsLoading(true);
    try {
      for (const file of Array.from(files)) {
        const extension = file.name.toLowerCase().split('.').pop();
        if (!['epub', 'pdf', 'mobi'].includes(extension || '')) {
          alert(`不支持的文件格式: ${file.name}`);
          continue;
        }

        // 转换文件为 Base64
        const base64Data = await fileToBase64(file);

        // 确定文件类型
        let fileType = 'application/octet-stream';
        if (extension === 'epub') fileType = 'application/epub+zip';
        else if (extension === 'pdf') fileType = 'application/pdf';
        else if (extension === 'mobi') fileType = 'application/x-mobipocket-ebook';

        const book: BookType = {
          id: uuidv4(),
          title: file.name.replace(/\.[^/.]+$/, ''),
          author: '未知作者',
          format: extension as 'epub' | 'pdf' | 'mobi',
          fileSize: file.size,
          progress: 0,
          addedAt: new Date(),
          totalPages: 0,
          currentPage: 0,
          fileData: base64Data,
          fileName: file.name,
          fileType: fileType,
        };

        addBook(book);
      }
    } catch (error) {
      console.error('文件处理错误:', error);
      alert('文件导入失败，请重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFileSelect(e.target.files);
      e.target.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files) {
      handleFileSelect(e.dataTransfer.files);
    }
  };

  const handleOpenBook = (book: BookType) => {
    setCurrentBook(book);
    setIsReading(true);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatDate = (date: Date): string => {
    return new Date(date).toLocaleDateString('zh-CN');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <BookOpen className="w-10 h-10 text-accent" />
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Hello Reader</h1>
              <p className="text-gray-500">网页版电子书阅读器</p>
            </div>
          </div>
          <button
            onClick={toggleSettings}
            className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm border border-gray-200 hover:border-accent hover:text-accent transition-colors"
          >
            <Settings className="w-5 h-5" />
            <span className="font-medium">设置</span>
          </button>
        </div>

        {/* Upload Section */}
        <div
          className={`mb-8 p-8 border-2 border-dashed rounded-2xl text-center transition-all cursor-pointer ${
            dragOver
              ? 'border-accent bg-accent/5'
              : 'border-gray-300 hover:border-accent hover:bg-gray-50'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => document.getElementById('file-input')?.click()}
        >
          <input
            id="file-input"
            type="file"
            multiple
            accept=".epub,.pdf,.mobi"
            className="hidden"
            onChange={handleInputChange}
          />
          <Upload className={`w-12 h-12 mx-auto mb-4 ${dragOver ? 'text-accent' : 'text-gray-400'}`} />
          <p className="text-lg font-medium text-gray-700 mb-2">
            拖拽文件到这里，或点击选择文件
          </p>
          <p className="text-sm text-gray-500">
            支持的格式：EPUB、PDF、MOBI
          </p>
        </div>

        {/* Books Grid */}
        {books.length > 0 ? (
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              我的书架 ({books.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {books.map((book) => (
                <div
                  key={book.id}
                  className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-shadow overflow-hidden group"
                >
                  {/* Book Cover / Preview */}
                  <div
                    className="h-48 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center cursor-pointer"
                    onClick={() => handleOpenBook(book)}
                  >
                    <div className="text-center p-4">
                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <>
                          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-2" />
                          <span className="text-xs font-medium text-gray-500 uppercase">
                            {book.format.toUpperCase()}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="h-1 bg-gray-100">
                    <div
                      className="h-full bg-accent transition-all"
                      style={{ width: `${book.progress}%` }}
                    />
                  </div>

                  {/* Book Info */}
                  <div className="p-4">
                    <h3
                      className="font-semibold text-gray-800 truncate mb-1 cursor-pointer hover:text-accent"
                      onClick={() => handleOpenBook(book)}
                    >
                      {book.title}
                    </h3>
                    <p className="text-sm text-gray-500 mb-3">{book.author}</p>
                    
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <div className="flex items-center gap-2">
                        <span>{formatFileSize(book.fileSize)}</span>
                        <span>•</span>
                        <span>{formatDate(book.addedAt)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleOpenBook(book)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-accent transition-colors"
                          title="打开阅读"
                        >
                          <BookOpen className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`确定要删除《${book.title}》吗？`)) {
                              deleteBook(book.id);
                            }
                          }}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-500 transition-colors"
                          title="删除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {book.progress > 0 && (
                      <p className="text-xs text-accent mt-2">
                        已阅读 {Math.round(book.progress)}%
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-16">
            <Book className="w-20 h-20 text-gray-200 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-gray-500 mb-2">书架空空如也</h3>
            <p className="text-gray-400">
              点击上方区域导入你的第一本电子书吧！
            </p>
          </div>
        )}
      </div>
      {/* 设置面板 */}
      {isSettingsOpen && (
        <SettingsPanel onClose={toggleSettings} />
      )}
    </div>
  );
};
