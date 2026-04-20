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

// 检测是否是二进制文件
const isBinaryFile = (bytes: Uint8Array): boolean => {
  // 检查前 1024 字节中是否有很多非打印字符
  let nonPrintable = 0;
  const sampleSize = Math.min(1024, bytes.length);
  
  for (let i = 0; i < sampleSize; i++) {
    const byte = bytes[i];
    // 0x00 (null) 或 0xFF 常见于二进制文件
    if (byte === 0x00 || byte === 0xFF) {
      return true;
    }
    // 非打印字符（除了常见的换行、制表符等）
    if (byte < 0x09 || (byte > 0x0D && byte < 0x20)) {
      nonPrintable++;
    }
  }
  
  // 如果超过 30% 是非打印字符，认为是二进制文件
  return nonPrintable > sampleSize * 0.3;
};

// 尝试检测文件编码
const detectEncoding = (bytes: Uint8Array): string => {
  // 检查 UTF-8 BOM
  if (bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) {
    return 'utf-8';
  }
  // 检查 UTF-16 LE BOM
  if (bytes[0] === 0xFF && bytes[1] === 0xFE) {
    return 'utf-16le';
  }
  // 检查 UTF-16 BE BOM
  if (bytes[0] === 0xFE && bytes[1] === 0xFF) {
    return 'utf-16be';
  }
  
  // 尝试检测是否是 UTF-8
  let isUTF8 = true;
  let i = 0;
  const sampleSize = Math.min(1024, bytes.length);
  
  while (i < sampleSize && isUTF8) {
    const byte = bytes[i];
    if (byte < 0x80) {
      // ASCII 字符
      i++;
    } else if (byte >= 0xC2 && byte <= 0xDF) {
      // 2 字节 UTF-8 序列
      if (i + 1 >= bytes.length || (bytes[i + 1] & 0xC0) !== 0x80) {
        isUTF8 = false;
      }
      i += 2;
    } else if (byte >= 0xE0 && byte <= 0xEF) {
      // 3 字节 UTF-8 序列
      if (i + 2 >= bytes.length || (bytes[i + 1] & 0xC0) !== 0x80 || (bytes[i + 2] & 0xC0) !== 0x80) {
        isUTF8 = false;
      }
      i += 3;
    } else if (byte >= 0xF0 && byte <= 0xF4) {
      // 4 字节 UTF-8 序列
      if (i + 3 >= bytes.length || (bytes[i + 1] & 0xC0) !== 0x80 || (bytes[i + 2] & 0xC0) !== 0x80 || (bytes[i + 3] & 0xC0) !== 0x80) {
        isUTF8 = false;
      }
      i += 4;
    } else {
      // 无效的 UTF-8 起始字节
      isUTF8 = false;
    }
  }
  
  if (isUTF8) {
    return 'utf-8';
  }
  
  // 默认为 GBK（常见于中文电子书）
  return 'gbk';
};

// 使用 TextDecoder 解码
const decodeBytes = (bytes: Uint8Array, encoding: string): string => {
  try {
    const decoder = new TextDecoder(encoding);
    return decoder.decode(bytes);
  } catch (e) {
    // 如果指定的编码失败，尝试 UTF-8
    try {
      const decoder = new TextDecoder('utf-8');
      return decoder.decode(bytes);
    } catch {
      // 最后尝试 Latin-1
      return String.fromCharCode.apply(null, Array.from(bytes));
    }
  }
};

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
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // 计算每页字符数
  const CHARS_PER_PAGE = 1500;

  // 加载文本文件
  useEffect(() => {
    if (!file) return;
    
    setLoading(true);
    setError(null);

    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const bytes = new Uint8Array(arrayBuffer);
        
        // 检查是否是二进制文件
        if (isBinaryFile(bytes)) {
          if (format === 'mobi') {
            setError(
              'MOBI 格式暂不支持直接解析。\n\n' +
              '建议：\n' +
              '1. 使用 Calibre 等工具将 MOBI 转换为 EPUB 格式\n' +
              '2. 或使用其他电子书转换工具'
            );
          } else {
            setError('文件看起来是二进制格式，无法作为文本文件读取。');
          }
          setLoading(false);
          return;
        }
        
        // 检测编码并解码
        const encoding = detectEncoding(bytes);
        let text = decodeBytes(bytes, encoding);
        
        // 清理文本
        text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
        
        // 移除控制字符（除了换行和制表符）
        text = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
        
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
      } catch (err) {
        console.error('文件读取错误:', err);
        setError(`文件读取失败: ${err instanceof Error ? err.message : '未知错误'}`);
        setLoading(false);
      }
    };

    reader.onerror = () => {
      setError('文件读取失败');
      setLoading(false);
    };

    // 使用 ArrayBuffer 读取，以便检测编码
    reader.readAsArrayBuffer(file);
  }, [file, format]);

  // 生成目录
  const generateTOC = (text: string): TOC => {
    const chapters: Chapter[] = [];
    
    // 匹配常见的章节标题模式
    const patterns = [
      /^第[一二三四五六七八九十百千万\d零壹贰叁肆伍陆柒捌玖拾佰仟]+[章回节篇]/gm,
      /^Chapter\s+\d+/gim,
      /^CHAPTER\s+\d+/gm,
      /^卷[一二三四五六七八九十百千万]+/gm,
      /^第[一二三四五六七八九十百千万]+部分/gm,
      /^Part\s+\d+/gim,
      /^\d+\.\s+[\u4e00-\u9fa5]/gm,
    ];

    const seenTitles = new Set<string>();
    
    patterns.forEach((pattern) => {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        const line = match[0].trim();
        const index = match.index || 0;
        const page = Math.ceil(index / CHARS_PER_PAGE);
        
        // 避免重复
        const key = `${line}-${page}`;
        if (!seenTitles.has(key) && line.length > 0 && line.length < 50) {
          seenTitles.add(key);
          chapters.push({
            id: uuidv4(),
            title: line,
            page: page > 0 ? page : 1,
            level: 1,
          });
        }
      }
    });

    // 去重并按页码排序
    const uniqueChapters = chapters
      .filter((chap, index, self) => 
        index === self.findIndex((c) => c.title === chap.title && c.page === chap.page)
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

  // 加载中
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

  // 错误状态
  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center max-w-md p-8 bg-white rounded-xl shadow-lg">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">无法读取文件</h3>
          <p className="text-gray-600 whitespace-pre-line text-sm mb-4">{error}</p>
          {format === 'mobi' && (
            <div className="mt-4 p-4 bg-yellow-50 rounded-lg text-left">
              <h4 className="font-medium text-yellow-800 mb-2">关于 MOBI 格式：</h4>
              <ul className="text-sm text-yellow-700 space-y-1">
                <li>• MOBI 是亚马逊的专有电子书格式</li>
                <li>• 建议使用 Calibre 转换为 EPUB</li>
                <li>• EPUB 格式有更好的兼容性</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    );
  }

  const currentContent = pages[currentPage - 1] || '';

  // 空内容
  if (!currentContent && pages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-gray-500">文件为空或无法读取</p>
        </div>
      </div>
    );
  }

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
            <p key={index} className="mb-4 text-justify">
              {paragraph || '\u00A0'}
            </p>
          ))}
        </div>
        
        {/* 页码指示 */}
        {totalPages > 0 && (
          <div className="text-center text-sm opacity-50 mt-12">
            — {currentPage} / {totalPages} —
          </div>
        )}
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
