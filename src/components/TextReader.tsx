import React, { useEffect, useState, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { TOC, Chapter } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface TextReaderProps {
  file: File;
  format: 'mobi' | 'txt';
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number, totalPages: number) => void;
  onTOCReady: (toc: TOC) => void;
  onTextSelect: (text: string) => void;
}

export const TextReader: React.FC<TextReaderProps> = ({
  file,
  format,
  currentPage,
  totalPages,
  onPageChange,
  onTOCReady,
  onTextSelect,
}) => {
  const { fontSize, fontFamily, backgroundColor, textColor } = useAppContext();
  const [content, setContent] = useState<string>('');
  const [pages, setPages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  // 计算每页字符数
  const CHARS_PER_PAGE = 1500;

  // 加载文本文件
  useEffect(() => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      let text = e.target?.result as string;
      
      // 对于 MOBI，这里简化处理，实际需要专门的解析库
      // 这里我们假设是纯文本或已转换的文本
      
      // 清理文本
      text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      
      // 分页
      const newPages: string[] = [];
      for (let i = 0; i < text.length; i += CHARS_PER_PAGE) {
        newPages.push(text.slice(i, i + CHARS_PER_PAGE));
      }
      
      // 尝试生成目录
      const toc = generateTOC(text);
      if (toc.chapters.length > 0) {
        onTOCReady(toc);
      }
      
      setContent(text);
      setPages(newPages);
      onPageChange(1, newPages.length);
      setLoading(false);
    };

    if (format === 'mobi') {
      // MOBI 格式需要特殊处理
      // 这里简化为读取为二进制，实际应该使用专门的库
      reader.readAsText(file);
    } else {
      reader.readAsText(file);
    }
  }, [file, format]);

  // 生成目录
  const generateTOC = (text: string): TOC => {
    const chapters: Chapter[] = [];
    
    // 匹配常见的章节标题模式
    const patterns = [
      /^第[一二三四五六七八九十百千万\d]+[章回节]/gm,
      /^Chapter\s+\d+/gim,
      /^CHAPTER\s+\d+/gm,
      /^\d+\.\s/gm,
    ];

    let chapterIndex = 0;
    patterns.forEach((pattern) => {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        const line = match[0].trim();
        const index = match.index || 0;
        const page = Math.ceil(index / CHARS_PER_PAGE);
        
        chapters.push({
          id: uuidv4(),
          title: line,
          page: page > 0 ? page : 1,
          level: 1,
        });
        chapterIndex++;
      }
    });

    // 去重并排序
    const uniqueChapters = chapters
      .filter((chap, index, self) => 
        index === self.findIndex((c) => c.title === chap.title)
      )
      .sort((a, b) => a.page - b.page);

    return {
      bookId: 'text-temp',
      chapters: uniqueChapters,
    };
  };

  // 监听文本选择
  useEffect(() => {
    const handleSelection = () => {
      const selection = window.getSelection();
      if (selection && selection.toString().trim()) {
        onTextSelect(selection.toString().trim());
      }
    };

    document.addEventListener('selectionchange', handleSelection);
    return () => document.removeEventListener('selectionchange', handleSelection);
  }, [onTextSelect]);

  // 键盘导航
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        if (currentPage > 1) {
          onPageChange(currentPage - 1, totalPages);
        }
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        if (currentPage < totalPages) {
          onPageChange(currentPage + 1, totalPages);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, totalPages, onPageChange]);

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

  const currentContent = pages[currentPage - 1] || '';

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-auto"
      style={{ backgroundColor }}
    >
      <div
        className="max-w-3xl mx-auto px-8 py-12"
        style={{
          color: textColor,
          fontFamily,
          fontSize: `${fontSize}px`,
          lineHeight: 1.8,
        }}
      >
        <div className="whitespace-pre-wrap">
          {currentContent.split('\n').map((paragraph, index) => (
            <p key={index} className="mb-4 text-justify first-letter:pl-8">
              {paragraph || '\u00A0'}
            </p>
          ))}
        </div>
        
        {/* 页码指示 */}
        <div className="text-center text-sm opacity-50 mt-12">
          — {currentPage} / {totalPages} —
        </div>
      </div>
    </div>
  );
};

// 导出文本导航 hook
export const useTextNavigation = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  const handlePageChange = (page: number, total: number) => {
    if (page < 1) page = 1;
    if (page > total) page = total;
    setCurrentPage(page);
    setTotalPages(total);
  };

  return {
    currentPage,
    totalPages,
    hasPrevious: currentPage > 1,
    hasNext: currentPage < totalPages,
    handlePageChange,
    setCurrentPage,
  };
};
