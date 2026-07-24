use crate::watcher::FileWatcher;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::Arc;
use tauri::{Manager, State, Window};
use tokio::sync::Mutex;

const MAX_RECENT_FILES: usize = 10;

#[derive(Debug, Serialize, Deserialize)]
pub struct RecentFile {
    pub path: String,
    pub name: String,
    #[serde(rename = "lastOpened")]
    pub last_opened: u64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct FileContent {
    pub path: String,
    pub name: String,
    pub content: String,
}

/// Open native file dialog and return selected file path
#[tauri::command]
pub async fn open_file_dialog(_window: Window) -> Result<FileContent, String> {
    // For now, use drag-and-drop to open files
    // Dialog plugin integration can be added later
    Err("Use drag-and-drop to open files".to_string())
}

/// Read file content from path
#[tauri::command]
pub async fn read_file_content(path: String) -> Result<FileContent, String> {
    let path_buf = PathBuf::from(&path);

    if !path_buf.exists() {
        return Err(format!("File not found: {}", path));
    }

    let content = fs::read_to_string(&path_buf)
        .map_err(|e| format!("Failed to read file: {}", e))?;

    let name = path_buf
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("Unknown")
        .to_string();

    Ok(FileContent { path, name, content })
}

/// Watch a file for changes
#[tauri::command]
pub async fn watch_file(
    path: String,
    window: Window,
    file_watcher: State<'_, Arc<Mutex<FileWatcher>>>,
) -> Result<(), String> {
    let path_buf = PathBuf::from(&path);

    if !path_buf.exists() {
        return Err(format!("File not found: {}", path));
    }

    let mut watcher = file_watcher.lock().await;
    watcher.watch(&path, window).await.map_err(|e| format!("Watch error: {}", e))?;

    Ok(())
}

/// Stop watching a file
#[tauri::command]
pub async fn unwatch_file(
    path: String,
    file_watcher: State<'_, Arc<Mutex<FileWatcher>>>,
) -> Result<(), String> {
    let mut watcher = file_watcher.lock().await;
    watcher.unwatch(&path).await.map_err(|e| format!("Unwatch error: {}", e))?;
    Ok(())
}

/// Get recent files list (using localStorage in frontend)
#[tauri::command]
pub async fn get_recent_files() -> Result<Vec<RecentFile>, String> {
    // For now, recent files are handled in frontend using localStorage
    Ok(vec![])
}

/// Add a file to recent files list (using localStorage in frontend)
#[tauri::command]
pub async fn add_recent_file(
    path: String,
    name: String,
) -> Result<Vec<RecentFile>, String> {
    // For now, recent files are handled in frontend using localStorage
    Ok(vec![])
}

/// Clear all recent files (using localStorage in frontend)
#[tauri::command]
pub async fn clear_recent_files() -> Result<(), String> {
    // For now, recent files are handled in frontend using localStorage
    Ok(())
}
