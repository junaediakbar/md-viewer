import { useState, useCallback, useEffect } from 'react';
import { ReactMarkdownRenderer as MarkdownRenderer, useScrollToHeading } from './components/ReactMarkdownRenderer';
import { TableOfContents } from './components/TableOfContents';
import { DropZone } from './components/DropZone';
import { Toolbar } from './components/Toolbar';
import { useColorMode } from './hooks/useColorMode';
import { useZoom } from './hooks/useZoom';
import { Heading, RecentFile } from './types';
import { getCachedPreferences, loadPreferences, setPreference } from './lib/preferences';
import './App.css';

const MAX_RECENT_FILES = 10;

function App() {
  const [content, setContent] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  // const [filePath, setFilePath] = useState<string>(''); // For future file watcher
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [currentHeading, setCurrentHeading] = useState<string | null>(null);
  const [showDropZone, setShowDropZone] = useState(true);
  const [recentFiles, setRecentFiles] = useState<RecentFile[]>(
    () => getCachedPreferences().recentFiles
  );

  const { isDark, toggleDarkMode } = useColorMode();
  const { zoom, zoomIn, zoomOut, resetZoom, canZoomIn, canZoomOut } = useZoom();
  const { scrollToHeading } = useScrollToHeading();

  useEffect(() => {
    loadPreferences().then((prefs) => setRecentFiles(prefs.recentFiles));
  }, []);

  const addRecentFile = useCallback(async (entry: RecentFile) => {
    const prefs = await loadPreferences();
    const updated = [
      entry,
      ...prefs.recentFiles.filter((file) => file.path !== entry.path),
    ].slice(0, MAX_RECENT_FILES);

    setRecentFiles(updated);
    await setPreference('recentFiles', updated);
  }, []);

  // Save file content
  const loadFile = useCallback(async (path: string, fileContent?: string) => {
    try {
      let finalContent = fileContent;
      let name = path.split('/').pop() || path.split('\\').pop() || 'Unknown';

      if (!finalContent) {
        // If content not provided, read via Tauri command
        const result = await invoke<{ path: string; name: string; content: string }>(
          'read_file_content',
          { path }
        );
        finalContent = result.content;
        name = result.name;
      }

      setContent(finalContent || '');
      setFileName(name);
      // setFilePath(path); // For future file watcher
      setShowDropZone(false);

      await addRecentFile({
        path,
        name,
        lastOpened: Date.now(),
      });
    } catch (error) {
      console.error('Failed to load file:', error);
      alert(`Failed to load file: ${error}`);
    }
  }, [addRecentFile]);

  // Handle file selection from browser
  const handleFileSelect = useCallback(async (file: File) => {
    try {
      const fileContent = await file.text();
      const path = (file as any).path || file.name;

      setContent(fileContent);
      setFileName(file.name);
      // setFilePath(path); // For future file watcher
      setShowDropZone(false);

      await addRecentFile({
        path,
        name: file.name,
        lastOpened: Date.now(),
      });
    } catch (error) {
      console.error('Failed to load file:', error);
      alert('Failed to load file. Please try again.');
    }
  }, [addRecentFile]);

  // Handle open file dialog
  const handleOpenFile = useCallback(() => {
    // Create a file input element
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.md,.markdown';
    input.onchange = async (e) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];
      if (file) {
        await handleFileSelect(file);
      }
    };
    input.click();
  }, [handleFileSelect]);

  // Handle recent file click
  const handleRecentFileClick = useCallback(async (recentFile: RecentFile) => {
    // For files from localStorage, we need to check if they still exist
    // For now, just try to load them
    await loadFile(recentFile.path);
  }, [loadFile]);

  // Handle heading click
  const handleHeadingClick = useCallback((id: string) => {
    scrollToHeading(id);
    setCurrentHeading(id);
  }, [scrollToHeading]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const cmdOrCtrl = isMac ? e.metaKey : e.ctrlKey;

      if (cmdOrCtrl) {
        switch (e.key) {
          case 'o':
            e.preventDefault();
            handleOpenFile();
            break;
          case 'w':
            e.preventDefault();
            setContent('');
            setFileName('');
            // setFilePath(''); // For future file watcher
            setShowDropZone(true);
            break;
          case '+':
          case '=':
            e.preventDefault();
            zoomIn();
            break;
          case '-':
            e.preventDefault();
            zoomOut();
            break;
          case '0':
            e.preventDefault();
            resetZoom();
            break;
          default:
            if (cmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'd') {
              e.preventDefault();
              toggleDarkMode();
            }
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleOpenFile, zoomIn, zoomOut, resetZoom, toggleDarkMode]);

  return (
    <div className={`app-root h-screen flex flex-col ${isDark ? 'dark' : ''}`}>
      <Toolbar
        isDark={isDark}
        onToggleDarkMode={toggleDarkMode}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onResetZoom={resetZoom}
        canZoomIn={canZoomIn}
        canZoomOut={canZoomOut}
        zoomLevel={zoom.level}
        fileName={fileName}
        onOpenFile={handleOpenFile}
        recentFiles={recentFiles}
        onRecentFileClick={handleRecentFileClick}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Table of Contents sidebar */}
        {content && headings.length > 0 && (
          <aside className="app-sidebar app-sidebar-toc w-64 flex-shrink-0 min-h-0">
            <TableOfContents
              headings={headings}
              currentHeading={currentHeading}
              onHeadingClick={handleHeadingClick}
            />
          </aside>
        )}

        {/* Main content area */}
        <main className="app-main flex-1 overflow-y-auto scrollbar-thin p-8">
          {showDropZone || !content ? (
            <DropZone onFileSelect={handleFileSelect} />
          ) : (
            <div className="max-w-4xl mx-auto">
              <MarkdownRenderer
                content={content}
                isDark={isDark}
                onHeadingsChange={setHeadings}
                onHeadingClick={setCurrentHeading}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

// Helper to invoke Tauri commands
async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  // Check if we're in Tauri environment
  if (typeof window !== 'undefined' && (window as any).__TAURI__) {
    return (window as any).__TAURI__.core.invoke(cmd, args);
  }
  // Fallback for development outside Tauri
  throw new Error('Tauri commands are only available in the desktop app');
}

export default App;
