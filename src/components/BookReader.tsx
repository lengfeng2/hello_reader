import React, { useState, useEffect, useCallback } from 'react';
import { useAppContext } from '../context/AppContext';
import { EpubReader, useEpubNavigation } from './EpubReader';
import { PdfReader, usePdfNavigation } from './PdfReader';
import { TextReader, useTextNavigation } from './TextReader';
import { ReaderToolbar } from './ReaderToolbar';
import { Sidebar } from './Sidebar';
import { SettingsPanel } from './SettingsPanel';
import { TranslationPanel } from './TranslationPanel';
import { TOC, Note } from '../types';
import { v4 as uuidv4 } from 'uuid';

export const BookReader: React.FC = () => {
  const {
    currentBook,
    currentBookFile,
    updateBook,
    currentBook: book,
    isSettingsOpen,
    toggleSettings,
    translateSelectedText,
    addNote,
    isSidebarOpen,
  } = useAppContext();

  // 目录状态
  const [toc, setToc] = useState<TOC | null>(null);

  // 选中的文本
  const [selectedText, setSelectedText] = useState('');

  // 加载状态
  const [isLoading, setIsLoading] = useState(true);

  // 导航状态 - 根据格式选择对应的导航
  const epubNav = useEpubNavigation();
  const pdfNav = usePdfNavigation();
  const textNav = useTextNavigation();

  // 等待文件加载
  useEffect(() => {
    if (!currentBook) {
      // 没有选中的书
      setIsLoading(false);
    } else if (currentBookFile === undefined) {
      // 文件正在加载中
      setIsLoading(true);
    } else {
      // 文件已经被加载（可能是 null 表示失败）
      setIsLoading(false);
    }
  }, [currentBook, currentBookFile]);

  // 根据书籍格式选择当前的导航
  const getCurrentNav = () => {
    if (!book) return epubNav;
    switch (book.format) {
      case 'epub':
        return epubNav;
      case 'pdf':
        return pdfNav;
      case 'mobi':
        return textNav;
      default:
        return epubNav;
    }
  };

  const currentNav = getCurrentNav();

  // 处理页面变化
  const handlePageChange = useCallback((page: number, totalPages: number) => {
    currentNav.handlePageChange(page, totalPages);
    
    // 更新书籍进度
    if (book && totalPages > 0) {
      const progress = (page / totalPages) * 100;
      updateBook({
        ...book,
        currentPage: page,
        totalPages: totalPages,
        progress: progress,
        lastReadAt: new Date(),
      });
    }
  }, [book, currentNav, updateBook]);

  // 处理目录准备就绪
  const handleTOCReady = useCallback((newToc: TOC) => {
    setToc(newToc);
  }, []);

  // 处理文本选择
  const handleTextSelect = useCallback((text: string) => {
    setSelectedText(text);
  }, []);

  // 翻译选中的文本
  const handleTranslate = () => {
    if (selectedText.trim()) {
      translateSelectedText(selectedText);
    }
  };

  // 添加笔记
  const handleAddNote = () => {
    if (!book || !selectedText.trim()) return;
    
    const note: Note = {
      id: uuidv4(),
      bookId: book.id,
      page: currentNav.currentPage,
      text: '',
      highlightText: selectedText,
      highlightColor: '#FFD700',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    addNote(note);
    setSelectedText('');
    alert('笔记已添加，请在侧边栏编辑内容');
  };

  // 导航到章节
  const handleNavigateToChapter = (page: number) => {
    currentNav.setCurrentPage(page);
  };

  // 导航到书签
  const handleNavigateToBookmark = (page: number) => {
    currentNav.setCurrentPage(page);
  };

  // 导航到笔记
  const handleNavigateToNote = (page: number) => {
    currentNav.setCurrentPage(page);
  };

  // 上一页
  const handlePrevPage = () => {
    if (currentNav.hasPrevious) {
      if (book?.format === 'pdf') {
        pdfNav.goToPrev();
      } else if (book?.format === 'epub') {
        // epub 阅读器内部处理
        currentNav.setCurrentPage(currentNav.currentPage - 1);
      } else {
        currentNav.setCurrentPage(currentNav.currentPage - 1);
      }
    }
  };

  // 下一页
  const handleNextPage = () => {
    if (currentNav.hasNext) {
      if (book?.format === 'pdf') {
        pdfNav.goToNext();
      } else if (book?.format === 'epub') {
        // epub 阅读器内部处理
        currentNav.setCurrentPage(currentNav.currentPage + 1);
      } else {
        currentNav.setCurrentPage(currentNav.currentPage + 1);
      }
    }
  };

  // 跳转到指定页
  const handleGoToPage = (page: number) => {
    currentNav.setCurrentPage(page);
  };

  // 渲染对应的阅读器
  const renderReader = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-accent/30 border-t-accent rounded-full animate-spin mb-4"></div>
            <p className="text-gray-500">正在加载书籍...</p>
          </div>
        </div>
      );
    }

    if (!book || !currentBookFile) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <p className="text-gray-500 mb-2">无法加载书籍</p>
            <p className="text-sm text-gray-400">请检查文件是否完整</p>
          </div>
        </div>
      );
    }

    switch (book.format) {
      case 'epub':
        return (
          <EpubReader
            file={currentBookFile}
            currentPage={epubNav.currentPage}
            totalPages={epubNav.totalPages}
            onPageChange={handlePageChange}
            onTOCReady={handleTOCReady}
            onTextSelect={handleTextSelect}
          />
        );
      case 'pdf':
        return (
          <PdfReader
            file={currentBookFile}
            currentPage={pdfNav.currentPage}
            totalPages={pdfNav.totalPages}
            onPageChange={handlePageChange}
            onTOCReady={handleTOCReady}
            onTextSelect={handleTextSelect}
          />
        );
      case 'mobi':
        return (
          <TextReader
            file={currentBookFile}
            format="mobi"
            currentPage={textNav.currentPage}
            totalPages={textNav.totalPages}
            onPageChange={handlePageChange}
            onTOCReady={handleTOCReady}
            onTextSelect={handleTextSelect}
          />
        );
      default:
        return (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500">不支持的格式: {book.format}</p>
          </div>
        );
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* 工具栏 */}
      <ReaderToolbar
        currentPage={currentNav.currentPage}
        totalPages={currentNav.totalPages}
        onPrevPage={handlePrevPage}
        onNextPage={handleNextPage}
        onGoToPage={handleGoToPage}
        hasPrevious={currentNav.hasPrevious}
        hasNext={currentNav.hasNext}
      />

      {/* 主内容区 */}
      <div className="flex-1 flex overflow-hidden mt-14 mb-14">
        {/* 侧边栏 */}
        <Sidebar
          toc={toc}
          onNavigateToChapter={handleNavigateToChapter}
          onNavigateToBookmark={handleNavigateToBookmark}
          onNavigateToNote={handleNavigateToNote}
        />

        {/* 阅读器区域 */}
        <div
          className={`flex-1 overflow-hidden transition-all ${
            isSidebarOpen ? 'ml-72' : 'ml-0'
          }`}
        >
          {renderReader()}
        </div>
      </div>

      {/* 选中文字的浮动工具栏 */}
      {selectedText && (
        <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-2 flex items-center gap-2">
            <button
              onClick={handleTranslate}
              className="px-4 py-2 text-sm font-medium text-accent hover:bg-accent/5 rounded-lg transition-colors flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
              </svg>
              翻译
            </button>
            <div className="w-px h-6 bg-gray-200" />
            <button
              onClick={handleAddNote}
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              添加笔记
            </button>
            <div className="w-px h-6 bg-gray-200" />
            <button
              onClick={() => setSelectedText('')}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* 设置面板 */}
      {isSettingsOpen && (
        <SettingsPanel onClose={toggleSettings} />
      )}

      {/* 翻译面板 */}
      <TranslationPanel />
    </div>
  );
};
