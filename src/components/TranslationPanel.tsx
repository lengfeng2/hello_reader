import React from 'react';
import { X, Loader2, Globe, Copy, Check } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useState } from 'react';

export const TranslationPanel: React.FC = () => {
  const {
    isTranslationOpen,
    selectedText,
    translationResult,
    isTranslating,
    closeTranslation,
    translateSelectedText,
  } = useAppContext();

  const [copied, setCopied] = useState(false);

  const handleCopyTranslation = async () => {
    if (translationResult) {
      await navigator.clipboard.writeText(translationResult);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyOriginal = async () => {
    if (selectedText) {
      await navigator.clipboard.writeText(selectedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!isTranslationOpen) return null;

  return (
    <div className="fixed bottom-16 right-4 z-50 w-80 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-accent text-white">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4" />
          <span className="text-sm font-medium">划词翻译</span>
        </div>
        <button
          onClick={closeTranslation}
          className="p-1 rounded hover:bg-white/20 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Original Text */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-gray-500 uppercase">原文</span>
            <button
              onClick={handleCopyOriginal}
              className="p-1 rounded hover:bg-gray-100 text-gray-400 transition-colors"
              title="复制原文"
            >
              {copied ? (
                <Check className="w-3 h-3 text-green-500" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg text-sm text-gray-700 max-h-32 overflow-y-auto">
            {selectedText || '未选择文本'}
          </div>
        </div>

        {/* Arrow */}
        <div className="flex justify-center">
          <div className="w-px h-4 bg-gray-200" />
        </div>

        {/* Translated Text */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-gray-500 uppercase">译文</span>
            <button
              onClick={handleCopyTranslation}
              className="p-1 rounded hover:bg-gray-100 text-gray-400 transition-colors"
              title="复制译文"
            >
              {copied ? (
                <Check className="w-3 h-3 text-green-500" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
          </div>
          <div className="p-3 bg-accent/5 rounded-lg text-sm text-gray-700 max-h-40 overflow-y-auto min-h-16">
            {isTranslating ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 text-accent animate-spin" />
              </div>
            ) : (
              translationResult || '翻译结果将显示在这里'
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-100">
        <p className="text-xs text-gray-400 text-center">
          提示：选中文本后点击"翻译"按钮即可翻译
        </p>
      </div>
    </div>
  );
};
