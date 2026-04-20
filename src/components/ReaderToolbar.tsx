import React from 'react';
import {
  ArrowLeft,
  Menu,
  Bookmark,
  MessageSquare,
  Settings,
  ChevronLeft,
  ChevronRight,
  Type,
  Sun,
  Moon,
  BookOpen,
  Eye,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';

interface ReaderToolbarProps {
  currentPage: number;
  totalPages: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  onGoToPage: (page: number) => void;
  hasPrevious: boolean;
  hasNext: boolean;
}

export const ReaderToolbar: React.FC<ReaderToolbarProps> = ({
  currentPage,
  totalPages,
  onPrevPage,
  onNextPage,
  onGoToPage,
  hasPrevious,
  hasNext,
}) => {
  const {
    currentBook,
    setIsReading,
    setCurrentBook,
    toggleSidebar,
    isSidebarOpen,
    sidebarTab,
    setSidebarTab,
    toggleSettings,
    addBookmark,
    bookmarks,
    fontSize,
    setFontSize,
    backgroundColor,
    setBackgroundColor,
    textColor,
    setTextColor,
  } = useAppContext();

  const handleBack = () => {
    setIsReading(false);
    setCurrentBook(null);
  };

  const handleAddBookmark = () => {
    if (!currentBook) return;
    const existingBookmark = bookmarks.find(
      (b) => b.bookId === currentBook.id && b.page === currentPage
    );
    if (existingBookmark) {
      alert('当前页面已添加书签');
      return;
    }
    addBookmark({
      id: Math.random().toString(36).substr(2, 9),
      bookId: currentBook.id,
      page: currentPage,
      createdAt: new Date(),
    });
    alert('书签已添加');
  };

  const handlePageInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const value = parseInt((e.target as HTMLInputElement).value);
      if (value >= 1 && value <= totalPages) {
        onGoToPage(value);
      }
    }
  };

  const backgroundOptions = [
    { name: '羊皮纸', color: '#F5F5DC' },
    { name: '白色', color: '#FFFFFF' },
    { name: '浅灰', color: '#F0F0F0' },
    { name: '护眼绿', color: '#CCE8CF' },
    { name: '深灰', color: '#2D2D2D' },
  ];

  const textColorOptions = [
    { name: '黑色', color: '#333333' },
    { name: '深灰', color: '#555555' },
    { name: '浅色', color: '#E0E0E0' },
  ];

  return (
    <>
      {/* Top Toolbar */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2">
            <button
              onClick={handleBack}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              title="返回书架"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="hidden md:block">
              <h2 className="font-medium text-gray-800 truncate max-w-xs">
                {currentBook?.title || '阅读'}
              </h2>
              <p className="text-xs text-gray-500">{currentBook?.author}</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setSidebarTab('toc')}
              className={`p-2 rounded-lg transition-colors ${
                sidebarTab === 'toc' && isSidebarOpen
                  ? 'bg-accent/10 text-accent'
                  : 'hover:bg-gray-100 text-gray-600'
              }`}
              title="目录"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setSidebarTab('bookmarks')}
              className={`p-2 rounded-lg transition-colors ${
                sidebarTab === 'bookmarks' && isSidebarOpen
                  ? 'bg-accent/10 text-accent'
                  : 'hover:bg-gray-100 text-gray-600'
              }`}
              title="书签"
            >
              <Bookmark className="w-5 h-5" />
            </button>
            <button
              onClick={() => setSidebarTab('notes')}
              className={`p-2 rounded-lg transition-colors ${
                sidebarTab === 'notes' && isSidebarOpen
                  ? 'bg-accent/10 text-accent'
                  : 'hover:bg-gray-100 text-gray-600'
              }`}
              title="笔记"
            >
              <MessageSquare className="w-5 h-5" />
            </button>
            <div className="w-px h-6 bg-gray-200 mx-1" />
            <button
              onClick={handleAddBookmark}
              className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
              title="添加书签"
            >
              <Bookmark className="w-5 h-5" />
            </button>
            <button
              onClick={toggleSidebar}
              className={`p-2 rounded-lg transition-colors ${
                isSidebarOpen
                  ? 'bg-accent/10 text-accent'
                  : 'hover:bg-gray-100 text-gray-600'
              }`}
              title="切换侧边栏"
            >
              <Eye className="w-5 h-5" />
            </button>
            <button
              onClick={toggleSettings}
              className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
              title="设置"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Toolbar */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-t border-gray-200">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2">
            <button
              onClick={onPrevPage}
              disabled={!hasPrevious}
              className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <input
                type="number"
                min={1}
                max={totalPages || 1}
                value={currentPage}
                className="w-14 text-center border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:border-accent"
                onKeyDown={handlePageInput}
                onChange={(e) => {
                  const value = parseInt(e.target.value);
                  if (value >= 1 && value <= totalPages) {
                    onGoToPage(value);
                  }
                }}
              />
              <span className="text-gray-500">/</span>
              <span className="text-gray-600">{totalPages || '-'}</span>
            </div>
            <button
              onClick={onNextPage}
              disabled={!hasNext}
              className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-gray-600" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            {/* Font Size */}
            <div className="hidden md:flex items-center gap-2">
              <Type className="w-4 h-4 text-gray-500" />
              <input
                type="range"
                min={12}
                max={32}
                value={fontSize}
                onChange={(e) => setFontSize(parseInt(e.target.value))}
                className="w-24 h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-accent"
              />
              <span className="text-xs text-gray-500 w-6">{fontSize}px</span>
            </div>

            {/* Progress */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">
                {totalPages > 0 ? Math.round((currentPage / totalPages) * 100) : 0}%
              </span>
              <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent transition-all"
                  style={{
                    width: `${totalPages > 0 ? (currentPage / totalPages) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
