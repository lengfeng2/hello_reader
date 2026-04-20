import React, { useState } from 'react';
import {
  Menu,
  Bookmark,
  MessageSquare,
  ChevronRight,
  Trash2,
  Edit2,
  X,
  Check,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { Chapter, TOC, Note, Bookmark as BookmarkType } from '../types';

interface SidebarProps {
  toc: TOC | null;
  onNavigateToChapter: (page: number) => void;
  onNavigateToBookmark: (page: number) => void;
  onNavigateToNote: (page: number) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  toc,
  onNavigateToChapter,
  onNavigateToBookmark,
  onNavigateToNote,
}) => {
  const {
    isSidebarOpen,
    sidebarTab,
    setSidebarTab,
    currentBook,
    bookmarks,
    notes,
    deleteBookmark,
    deleteNote,
    updateNote,
  } = useAppContext();

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  const bookBookmarks = currentBook
    ? bookmarks.filter((b) => b.bookId === currentBook.id)
    : [];
  const bookNotes = currentBook
    ? notes.filter((n) => n.bookId === currentBook.id)
    : [];

  const startEditNote = (note: Note) => {
    setEditingNoteId(note.id);
    setEditingNoteText(note.text);
  };

  const saveEditNote = (note: Note) => {
    updateNote({
      ...note,
      text: editingNoteText,
      updatedAt: new Date(),
    });
    setEditingNoteId(null);
    setEditingNoteText('');
  };

  const cancelEditNote = () => {
    setEditingNoteId(null);
    setEditingNoteText('');
  };

  const formatDate = (date: Date): string => {
    return new Date(date).toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isSidebarOpen) return null;

  const renderTOC = () => {
    if (!toc || toc.chapters.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-48 text-gray-400">
          <Menu className="w-10 h-10 mb-2" />
          <p className="text-sm">暂无目录</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col">
        {toc.chapters.map((chapter) => (
          <button
            key={chapter.id}
            onClick={() => onNavigateToChapter(chapter.page)}
            className={`text-left px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors ${
              chapter.level > 1 ? 'pl-8' : ''
            }`}
            style={{ paddingLeft: `${chapter.level * 12 + 12}px` }}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 truncate">{chapter.title}</span>
              <span className="text-xs text-gray-400 ml-2 flex-shrink-0">
                {chapter.page}
              </span>
            </div>
          </button>
        ))}
      </div>
    );
  };

  const renderBookmarks = () => {
    if (bookBookmarks.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-48 text-gray-400">
          <Bookmark className="w-10 h-10 mb-2" />
          <p className="text-sm">暂无书签</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-1">
        {bookBookmarks.map((bookmark) => (
          <div
            key={bookmark.id}
            className="group flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <button
              onClick={() => onNavigateToBookmark(bookmark.page)}
              className="flex-1 text-left"
            >
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-accent" />
                <span className="text-sm font-medium text-gray-700">
                  第 {bookmark.page} 页
                </span>
              </div>
              {bookmark.note && (
                <p className="text-xs text-gray-500 mt-1 ml-6">{bookmark.note}</p>
              )}
              <p className="text-xs text-gray-400 mt-1 ml-6">
                {formatDate(bookmark.createdAt)}
              </p>
            </button>
            <button
              onClick={() => deleteBookmark(bookmark.id)}
              className="p-1.5 rounded opacity-0 group-hover:opacity-100 hover:bg-red-50 text-gray-400 hover:text-red-500 transition-all"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    );
  };

  const renderNotes = () => {
    if (bookNotes.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-48 text-gray-400">
          <MessageSquare className="w-10 h-10 mb-2" />
          <p className="text-sm">暂无笔记</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-2">
        {bookNotes.map((note) => (
          <div
            key={note.id}
            className="group p-3 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-start justify-between">
              <button
                onClick={() => onNavigateToNote(note.page)}
                className="flex-1 text-left"
              >
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: note.highlightColor || '#FFD700' }}
                  />
                  <span className="text-sm font-medium text-gray-700">
                    第 {note.page} 页
                  </span>
                </div>
                {note.highlightText && (
                  <p className="text-xs text-gray-500 italic mb-2 ml-5 border-l-2 border-gray-200 pl-2">
                    "{note.highlightText}"
                  </p>
                )}
              </button>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {editingNoteId === note.id ? (
                  <>
                    <button
                      onClick={() => saveEditNote(note)}
                      className="p-1 rounded hover:bg-green-50 text-green-600"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={cancelEditNote}
                      className="p-1 rounded hover:bg-gray-100 text-gray-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => startEditNote(note)}
                      className="p-1 rounded hover:bg-blue-50 text-blue-600"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteNote(note.id)}
                      className="p-1 rounded hover:bg-red-50 text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
            {editingNoteId === note.id ? (
              <textarea
                value={editingNoteText}
                onChange={(e) => setEditingNoteText(e.target.value)}
                className="w-full mt-2 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:border-accent"
                rows={3}
                autoFocus
              />
            ) : (
              <p className="text-sm text-gray-600 ml-5">{note.text}</p>
            )}
            <p className="text-xs text-gray-400 mt-1 ml-5">
              {formatDate(note.createdAt)}
            </p>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="fixed left-0 top-14 bottom-14 w-72 bg-white border-r border-gray-200 z-40 flex flex-col">
      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        {[
          { id: 'toc' as const, label: '目录', icon: Menu },
          { id: 'bookmarks' as const, label: '书签', icon: Bookmark },
          { id: 'notes' as const, label: '笔记', icon: MessageSquare },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSidebarTab(tab.id)}
            className={`flex-1 flex flex-col items-center gap-1 py-3 text-xs font-medium transition-colors border-b-2 ${
              sidebarTab === tab.id
                ? 'text-accent border-accent'
                : 'text-gray-500 border-transparent hover:text-gray-700'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {sidebarTab === 'toc' && renderTOC()}
        {sidebarTab === 'bookmarks' && renderBookmarks()}
        {sidebarTab === 'notes' && renderNotes()}
      </div>
    </div>
  );
};
