import type { ColorMode, RecentFile, ZoomLevel } from '../types';
import { isTauri } from './tauri';

export interface AppPreferences {
  colorMode: ColorMode;
  zoom: ZoomLevel;
  recentFiles: RecentFile[];
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  colorMode: { mode: 'system' },
  zoom: { level: 100 },
  recentFiles: [],
};

const STORE_FILE = 'preferences.json';
const LOCAL_STORAGE_KEY = 'md-reader-preferences';

/** Legacy keys from sebelum preferences disatukan */
const LEGACY_KEYS = {
  colorMode: 'color-mode',
  zoom: 'zoom-level',
  recentFiles: 'recent_files',
} as const;

let cache: AppPreferences | null = null;
let storePromise: Promise<import('@tauri-apps/plugin-store').Store> | null = null;

async function getStore() {
  if (!storePromise) {
    const { Store } = await import('@tauri-apps/plugin-store');
    storePromise = Store.load(STORE_FILE);
  }
  return storePromise;
}

function readLocalPreferences(): Partial<AppPreferences> {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as Partial<AppPreferences>;
    }
  } catch {
    // ignore corrupt data
  }
  return {};
}

function readLegacyPreferences(): Partial<AppPreferences> {
  const legacy: Partial<AppPreferences> = {};

  try {
    const colorMode = localStorage.getItem(LEGACY_KEYS.colorMode);
    if (colorMode) legacy.colorMode = JSON.parse(colorMode);

    const zoom = localStorage.getItem(LEGACY_KEYS.zoom);
    if (zoom) legacy.zoom = JSON.parse(zoom);

    const recentFiles = localStorage.getItem(LEGACY_KEYS.recentFiles);
    if (recentFiles) legacy.recentFiles = JSON.parse(recentFiles);
  } catch {
    // ignore corrupt legacy data
  }

  return legacy;
}

function writeLocalPreferences(prefs: AppPreferences): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(prefs));
  } catch (error) {
    console.error('Failed to save preferences to localStorage:', error);
  }
}

function clearLegacyPreferences(): void {
  Object.values(LEGACY_KEYS).forEach((key) => localStorage.removeItem(key));
}

function mergePreferences(partial?: Partial<AppPreferences> | null): AppPreferences {
  return {
    ...DEFAULT_PREFERENCES,
    ...partial,
    colorMode: { ...DEFAULT_PREFERENCES.colorMode, ...partial?.colorMode },
    zoom: { ...DEFAULT_PREFERENCES.zoom, ...partial?.zoom },
    recentFiles: partial?.recentFiles ?? DEFAULT_PREFERENCES.recentFiles,
  };
}

/** Baca preferensi dari cache sinkron (localStorage) untuk initial render. */
export function getCachedPreferences(): AppPreferences {
  if (cache) return { ...cache };
  return mergePreferences({
    ...readLocalPreferences(),
    ...readLegacyPreferences(),
  });
}

export async function loadPreferences(): Promise<AppPreferences> {
  if (cache) return { ...cache };

  let partial: Partial<AppPreferences> = {
    ...readLegacyPreferences(),
    ...readLocalPreferences(),
  };

  if (isTauri()) {
    try {
      const store = await getStore();
      const stored = await store.get<Partial<AppPreferences>>('app');
      if (stored) {
        partial = { ...partial, ...stored };
      }
    } catch (error) {
      console.error('Failed to load preferences from Tauri store:', error);
    }
  }

  cache = mergePreferences(partial);

  if (isTauri()) {
    try {
      const store = await getStore();
      await store.set('app', cache);
    } catch (error) {
      console.error('Failed to migrate preferences to Tauri store:', error);
    }
  } else {
    writeLocalPreferences(cache);
  }

  clearLegacyPreferences();
  return { ...cache };
}

export async function savePreferences(updates: Partial<AppPreferences>): Promise<AppPreferences> {
  const current = cache ?? (await loadPreferences());
  cache = mergePreferences({ ...current, ...updates });

  if (isTauri()) {
    try {
      const store = await getStore();
      await store.set('app', cache);
    } catch (error) {
      console.error('Failed to save preferences to Tauri store:', error);
    }
  }

  writeLocalPreferences(cache);
  return { ...cache };
}

export async function setPreference<K extends keyof AppPreferences>(
  key: K,
  value: AppPreferences[K]
): Promise<AppPreferences> {
  return savePreferences({ [key]: value });
}
