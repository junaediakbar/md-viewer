import { Moon, Sun, ZoomIn, ZoomOut, RotateCcw, FileText, Clock, ChevronDown } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { RecentFile } from '../types';

interface ToolbarProps {
  isDark: boolean;
  onToggleDarkMode: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  canZoomIn: boolean;
  canZoomOut: boolean;
  zoomLevel: number;
  fileName?: string;
  onOpenFile?: () => void;
  recentFiles?: RecentFile[];
  onRecentFileClick?: (file: RecentFile) => void;
}

export function Toolbar({
  isDark,
  onToggleDarkMode,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  canZoomIn,
  canZoomOut,
  zoomLevel,
  fileName,
  onOpenFile,
  recentFiles = [],
  onRecentFileClick,
}: ToolbarProps) {
  const [showRecent, setShowRecent] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowRecent(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRecentFileClick = (file: RecentFile) => {
    onRecentFileClick?.(file);
    setShowRecent(false);
  };

  return (
    <header className="app-toolbar flex items-center justify-between px-4 py-2">
      <div className="flex items-center gap-4">
        <button
          onClick={onOpenFile}
          className="icon-btn"
          title="Open file (Cmd/Ctrl+O)"
        >
          <FileText className="w-5 h-5" />
        </button>

        {recentFiles.length > 0 && (
          <div ref={dropdownRef} className="relative">
            <button
              onClick={() => setShowRecent(!showRecent)}
              className="icon-btn flex items-center gap-1 px-2 py-1"
              title="Recent files"
            >
              <Clock className="w-4 h-4" />
              <ChevronDown className="w-3 h-3" />
            </button>

            {showRecent && (
              <div className="dropdown-menu absolute top-full left-0 mt-1 w-64 rounded-lg shadow-lg z-50">
                <div className="p-2 border-b" style={{ borderColor: 'var(--gh-border-default)' }}>
                  <span className="text-xs font-semibold uppercase text-muted">
                    Recent Files
                  </span>
                </div>
                <ul className="max-h-64 overflow-y-auto">
                  {recentFiles.map((file) => (
                    <li key={file.path}>
                      <button
                        onClick={() => handleRecentFileClick(file)}
                        className="dropdown-item w-full text-left px-3 py-2 transition-colors"
                      >
                        <div className="truncate text-sm font-medium">{file.name}</div>
                        <div className="truncate text-xs text-muted">{file.path}</div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col">
          <h1 className="text-lg font-semibold">MD Reader</h1>
          {fileName && (
            <span className="text-xs text-muted truncate max-w-md">{fileName}</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-xs text-muted px-2">{zoomLevel}%</span>
        <button
          onClick={onZoomOut}
          disabled={!canZoomOut}
          className="icon-btn"
          title="Zoom out (Cmd/Ctrl+-)"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={onResetZoom}
          className="icon-btn"
          title="Reset zoom (Cmd/Ctrl+0)"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          onClick={onZoomIn}
          disabled={!canZoomIn}
          className="icon-btn"
          title="Zoom in (Cmd/Ctrl++)"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <div className="toolbar-divider" />
        <button
          onClick={onToggleDarkMode}
          className="icon-btn"
          title="Toggle dark mode (Cmd/Ctrl+Shift+D)"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
