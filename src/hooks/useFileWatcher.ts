import { useEffect, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';

export interface FileWatcherEvent {
  path: string;
}

export function useFileWatcher(filePath: string | null, onFileChange: () => void) {
  const [isWatching, setIsWatching] = useState(false);

  useEffect(() => {
    if (!filePath) {
      setIsWatching(false);
      return;
    }

    let isMounted = true;

    async function startWatching() {
      try {
        // Start watching the file
        await invoke('watch_file', { path: filePath });

        if (isMounted) {
          setIsWatching(true);
        }

        // Listen for file change events
        const unlisten = await listen<FileWatcherEvent>('file-changed', (event) => {
          if (event.payload.path === filePath) {
            onFileChange();
          }
        });

        return () => {
          unlisten();
        };
      } catch (error) {
        console.error('Failed to watch file:', error);
        if (isMounted) {
          setIsWatching(false);
        }
      }
    }

    const cleanupPromise = startWatching();

    return () => {
      isMounted = false;

      // Cleanup: stop watching
      cleanupPromise.then((cleanup) => {
        cleanup?.();

        invoke('unwatch_file', { path: filePath }).catch((error) => {
          console.error('Failed to unwatch file:', error);
        });
      });
    };
  }, [filePath, onFileChange]);

  return { isWatching };
}
