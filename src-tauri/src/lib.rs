// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod watcher;

use commands::*;
use watcher::FileWatcher;

use std::sync::Arc;
use tauri::Manager;
use tokio::sync::Mutex;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .setup(|app| {
            // Initialize file watcher
            let file_watcher = Arc::new(Mutex::new(FileWatcher::new()));
            app.manage(file_watcher);

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            open_file_dialog,
            read_file_content,
            watch_file,
            unwatch_file,
            get_recent_files,
            add_recent_file,
            clear_recent_files
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
