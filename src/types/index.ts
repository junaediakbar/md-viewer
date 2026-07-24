// Application types

export interface MarkdownFile {
  path: string;
  name: string;
  content: string;
}

export interface RecentFile {
  path: string;
  name: string;
  lastOpened: number;
}

export interface Heading {
  id: string;
  level: number;
  text: string;
  children?: Heading[];
}

export interface ColorMode {
  mode: 'light' | 'dark' | 'system';
}

export interface ZoomLevel {
  level: number; // 100 is default
}

export interface FileWatcherState {
  isWatching: boolean;
  filePath: string | null;
}
