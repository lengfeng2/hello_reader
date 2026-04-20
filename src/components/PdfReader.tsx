import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { useAppContext } from '../context/AppContext';
import { TOC, Chapter } from '../types';
import { v4 as uuidv4 } from 'uuid';

// 配置 PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;

interface PdfReaderProps {
  file: File;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number, totalPages: number) => void;
  onTOCReady: (toc: TOC) => void;
  onTextSelect: (text: string) => void;
}

export const PdfReader: React.FC<PdfReaderProps> = ({
  file,
  currentPage,
  totalPages,
  onPageChange,
  onTOCReady,
  onTextSelect,
}) => {
  const { fontSize, fontFamily, backgroundColor, textColor } = useAppContext();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [pageRendering, setPageRendering] = useState(false);
  const [pageNumPending, setPageNumPending] = useState<number | null>(null);
  const [scale, setScale] = useState(1.5);

  // 加载 PDF
  useEffect(() => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const doc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        setPdfDoc(doc);
        
        // 更新总页数
        onPageChange(1, doc.numPages);
        
        // 解析目录
        try {
          const outline = await doc.getOutline();
          if (outline && outline.length > 0) {
            const chapters: Chapter[] = parseOutline(outline, 1);
            const toc: TOC = {
              bookId: 'pdf-temp',
              chapters,
            };
            onTOCReady(toc);
          }
        } catch (err) {
          console.log('PDF has no outline');
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Failed to load PDF:', error);
        setLoading(false);
      }
    };
    reader.readAsArrayBuffer(file);
  }, [file]);

  // 解析 PDF 大纲
  const parseOutline = (items: any[], level: number): Chapter[] => {
    const chapters: Chapter[] = [];
    
    items.forEach((item, index) => {
      const chapter: Chapter = {
        id: uuidv4(),
        title: item.title || `第 ${index + 1} 章`,
        page: 1, // PDF 大纲的页码需要从 dest 中解析
        level,
      };
      
      // 尝试从 dest 中获取页码
      if (item.dest) {
        // 简单处理，实际需要更复杂的解析
        chapter.page = level + index;
      }
      
      chapters.push(chapter);
      
      if (item.items) {
        const childChapters = parseOutline(item.items, level + 1);
        chapters.push(...childChapters);
      }
    });
    
    return chapters;
  };

  // 渲染页面
  const renderPage = async (num: number) => {
    if (!pdfDoc || !canvasRef.current) return;
    
    setPageRendering(true);
    
    try {
      const page = await pdfDoc.getPage(num);
      
      // 计算缩放比例以适应容器
      const container = containerRef.current;
      let currentScale = scale;
      
      if (container) {
        const containerWidth = container.clientWidth - 40;
        const viewport1 = page.getViewport({ scale: 1 });
        const newScale = containerWidth / viewport1.width;
        currentScale = Math.min(newScale, 2);
        if (currentScale !== scale) {
          setScale(currentScale);
        }
      }
      
      const viewport = page.getViewport({ scale: currentScale });
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      if (!context) {
        setPageRendering(false);
        return;
      }
      
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      
      const renderContext = {
        canvasContext: context,
        viewport: viewport,
      };
      
      const renderTask = page.render(renderContext);
      await renderTask.promise;
      
      setPageRendering(false);
      
      if (pageNumPending !== null) {
        const nextPage = pageNumPending;
        setPageNumPending(null);
        renderPage(nextPage);
      }
    } catch (error) {
      console.error('Failed to render page:', error);
      setPageRendering(false);
    }
  };

  // 页面变化时渲染
  useEffect(() => {
    if (pdfDoc && currentPage > 0) {
      if (pageRendering) {
        setPageNumPending(currentPage);
      } else {
        renderPage(currentPage);
      }
    }
  }, [pdfDoc, currentPage]);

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
          <p className="text-gray-500">正在加载 PDF...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-auto flex justify-center"
      style={{ backgroundColor }}
    >
      <div 
        className="relative shadow-lg"
        style={{ 
          color: textColor,
          fontFamily,
          fontSize: `${fontSize}px`,
        }}
      >
        <canvas
          ref={canvasRef}
          className="block"
          style={{ maxWidth: '100%', height: 'auto' }}
        />
        {pageRendering && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/50">
            <div className="w-8 h-8 border-4 border-accent/30 border-t-accent rounded-full animate-spin"></div>
          </div>
        )}
      </div>
    </div>
  );
};

// 导出 PDF 导航 hook
export const usePdfNavigation = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  const handlePageChange = (page: number, total: number) => {
    if (page < 1) page = 1;
    if (page > total) page = total;
    setCurrentPage(page);
    setTotalPages(total);
  };

  const goToPrev = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToNext = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  return {
    currentPage,
    totalPages,
    hasPrevious: currentPage > 1,
    hasNext: currentPage < totalPages,
    handlePageChange,
    setCurrentPage,
    goToPrev,
    goToNext,
  };
};
