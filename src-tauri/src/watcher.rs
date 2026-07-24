use std::collections::HashMap;
use std::path::PathBuf;
use tauri::Window;

pub struct FileWatcher {
    watched_paths: HashMap<PathBuf, Window>,
}

impl FileWatcher {
    pub fn new() -> Self {
        Self {
            watched_paths: HashMap::new(),
        }
    }

    pub async fn watch(&mut self, path: &str, window: Window) -> notify::Result<()> {
        let path_buf = PathBuf::from(path);

        // Check if already watching
        if self.watched_paths.contains_key(&path_buf) {
            return Ok(());
        }

        // Add path to watched list
        self.watched_paths.insert(path_buf, window);

        // Note: For MVP, we're just tracking paths
        // Full file watching will be implemented with proper notify integration
        Ok(())
    }

    pub async fn unwatch(&mut self, path: &str) -> notify::Result<()> {
        let path_buf = PathBuf::from(path);

        // Remove from tracked paths
        self.watched_paths.remove(&path_buf);

        Ok(())
    }

    pub fn is_watching(&self, path: &str) -> bool {
        let path_buf = PathBuf::from(path);
        self.watched_paths.contains_key(&path_buf)
    }
}

impl Default for FileWatcher {
    fn default() -> Self {
        Self::new()
    }
}
