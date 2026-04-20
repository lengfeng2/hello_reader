import React, { useEffect, useRef, useState } from 'react';
import ePub, { Book as EpubBook, Rendition, Location } from 'epubjs';
import { useAppContext } from '../context/AppContext';
import { TOC, Chapter } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface EpubReaderProps {
  file: File;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number, totalPages: number) => void;
  onTOCReady: (toc: TOC) => void;
  onTextSelect: (text: string) => void;
}

export const EpubReader: React.FC<EpubReaderProps> = ({
  file,
  currentPage,
  totalPages,
  onPageChange,
  onTOCReady,
  onTextSelect,
}) => {
  const { fontSize, fontFamily, backgroundColor, textColor } = useAppContext();
  const viewerRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<EpubBook | null>(null);
  const renditionRef = useRef<Rendition | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!viewerRef.current || !file) return;

    const url = URL.createObjectURL(file);
    const book = ePub(url);
    bookRef.current = book;

    const rendition = book.renderTo(viewerRef.current, {
      width: '100%',
      height: '100%',
      spread: 'none',
    });
    renditionRef.current = rendition;

    // 添加超时机制
    const loadTimeout = setTimeout(() => {
      console.warn('EPUB loading timeout');
      setLoading(false);
    }, 30000);

    // 加载书籍
    rendition.display()
      .then(() => {
        clearTimeout(loadTimeout);
        setInitialized(true);
        setLoading(false);
        
        // 解析目录（独立的 Promise 链）
        book.loaded.navigation
          .then((navigation) => {
            if (navigation && navigation.toc) {
              const chapters: Chapter[] = navigation.toc.map((item, index) => ({
                id: uuidv4(),
                title: item.label,
                page: index + 1,
                level: item.parent ? 2 : 1,
              }));
              
              const toc: TOC = {
                bookId: 'epub-temp',
                chapters,
              };
              onTOCReady(toc);
            }
          })
          .catch((navError) => {
            console.warn('Failed to load EPUB navigation:', navError);
            // 导航加载失败不影响阅读
          });
      })
      .catch((error) => {
        clearTimeout(loadTimeout);
        console.error('Failed to load EPUB:', error);
        setLoading(false);
      });

    // 监听分页变化
    rendition.on('relocated', (location: Location) => {
      const start = location.start;
      const end = location.end;
      
      // 计算当前页和总页数
      book.locations.generate(1024).then(() => {
        const currentLocation = book.locations.currentLocation();
        if (currentLocation) {
          const total = book.locations.total;
          const current = currentLocation.start;
          const percentage = (current / total) * 100;
          const estimatedPage = Math.ceil((percentage / 100) * 100);
          onPageChange(estimatedPage, 100);
        }
      });
    });

    // 监听文本选择
    rendition.on('selected', (cfiRange, contents) => {
      const selection = contents.window.getSelection();
      if (selection && selection.toString().trim()) {
        onTextSelect(selection.toString().trim());
      }
    });

    return () => {
      if (renditionRef.current) {
        renditionRef.current.destroy();
      }
      if (bookRef.current) {
        bookRef.current.destroy();
      }
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // 应用阅读设置
  useEffect(() => {
    if (!renditionRef.current || !initialized) return;

    renditionRef.current.themes.fontSize(`${fontSize}px`);
    renditionRef.current.themes.fontFamily(fontFamily);
    renditionRef.current.themes.background(backgroundColor);
    renditionRef.current.themes.foreground(textColor);

    // 添加自定义样式
    renditionRef.current.themes.injectStyle(`
      body {
        font-family: ${fontFamily};
        font-size: ${fontSize}px !important;
        line-height: 1.8;
        background-color: ${backgroundColor};
        color: ${textColor};
      }
      p {
        text-indent: 2em;
        margin-bottom: 0.5em;
      }
      ::selection {
        background-color: rgba(74, 111, 165, 0.3);
      }
    `);
  }, [fontSize, fontFamily, backgroundColor, textColor, initialized]);

  // 翻页方法
  const goToPage = (page: number) => {
    if (!renditionRef.current || !bookRef.current) return;
    
    // 简单的百分比导航
    const percentage = page / 100;
    renditionRef.current.display(percentage);
  };

  const goToPrev = () => {
    if (renditionRef.current) {
      renditionRef.current.prev();
    }
  };

  const goToNext = () => {
    if (renditionRef.current) {
      renditionRef.current.next();
    }
  };

  // 暴露方法给父组件
  useEffect(() => {
    // 这里可以通过 ref 暴露方法，但为了简单，我们在父组件中处理
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-accent/30 border-t-accent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500">正在加载书籍...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={viewerRef}
      className="w-full h-full"
      style={{ backgroundColor }}
    />
  );
};

// 导出翻页方法供外部使用
export const useEpubNavigation = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [hasNext, setHasNext] = useState(true);

  const handlePageChange = (page: number, total: number) => {
    setCurrentPage(page);
    setTotalPages(total);
    setHasPrevious(page > 1);
    setHasNext(page < total);
  };

  return {
    currentPage,
    totalPages,
    hasPrevious,
    hasNext,
    handlePageChange,
    setCurrentPage,
  };
};
