import { useState, useEffect, useCallback } from 'react';
import { ZoomLevel } from '../types';
import { getCachedPreferences, loadPreferences, setPreference } from '../lib/preferences';

const MIN_ZOOM = 50;
const MAX_ZOOM = 200;
const ZOOM_STEP = 10;

function applyZoom(level: number) {
  document.documentElement.style.fontSize = `${level}%`;
}

export function useZoom() {
  const [zoom, setZoomState] = useState<ZoomLevel>(() => {
    const cached = getCachedPreferences().zoom;
    applyZoom(cached.level);
    return cached;
  });

  useEffect(() => {
    loadPreferences().then((prefs) => {
      setZoomState(prefs.zoom);
      applyZoom(prefs.zoom.level);
    });
  }, []);

  const setZoom = useCallback(async (level: number) => {
    const clampedLevel = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, level));
    const newZoom: ZoomLevel = { level: clampedLevel };
    setZoomState(newZoom);
    applyZoom(clampedLevel);
    await setPreference('zoom', newZoom);
  }, []);

  const zoomIn = useCallback(() => {
    setZoom(zoom.level + ZOOM_STEP);
  }, [zoom.level, setZoom]);

  const zoomOut = useCallback(() => {
    setZoom(zoom.level - ZOOM_STEP);
  }, [zoom.level, setZoom]);

  const resetZoom = useCallback(() => {
    setZoom(100);
  }, [setZoom]);

  return {
    zoom,
    setZoom,
    zoomIn,
    zoomOut,
    resetZoom,
    canZoomIn: zoom.level < MAX_ZOOM,
    canZoomOut: zoom.level > MIN_ZOOM,
  };
}
