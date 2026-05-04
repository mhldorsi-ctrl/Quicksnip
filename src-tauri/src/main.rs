#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{Emitter, Manager, WebviewWindow};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, ShortcutState, Shortcut};
use tauri_plugin_store::StoreExt;

#[tauri::command]
fn close_window(window: WebviewWindow) {
    window.hide().unwrap();
}

#[tauri::command]
fn close_mini(app: tauri::AppHandle) {
    if let Some(w) = app.get_webview_window("mini") {
        w.hide().unwrap();
    }
}

#[tauri::command]
fn show_main(app: tauri::AppHandle) {
    if let Some(mini) = app.get_webview_window("mini") {
        mini.hide().unwrap();
    }
    if let Some(main) = app.get_webview_window("main") {
        main.show().unwrap();
        main.set_focus().unwrap();
    }
}

fn open_mini(app: &tauri::AppHandle) {
    // Legge snippets dallo store e li manda al mini popup
    if let Ok(store) = app.store("snippets.json") {
        let snippets = store.get("snippets").unwrap_or_default();
        if let Some(mini) = app.get_webview_window("mini") {
            mini.emit("reload-snippets", snippets).unwrap();
            mini.show().unwrap();
            mini.set_focus().unwrap();
        }
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .invoke_handler(tauri::generate_handler![close_window, close_mini, show_main])
        .setup(|app| {
            let app_handle = app.handle().clone();
            let last_toggle = Arc::new(Mutex::new(Instant::now() - Duration::from_secs(1)));

            // ⌥ + Space → full popup
            let shortcut_full = Shortcut::new(Some(Modifiers::ALT), Code::Space);
            app.global_shortcut().on_shortcut(shortcut_full, move |_app, _shortcut, event| {
                if event.state() != ShortcutState::Pressed { return; }
                let mut last = last_toggle.lock().unwrap();
                if last.elapsed() < Duration::from_millis(300) { return; }
                *last = Instant::now();

                let window = app_handle.get_webview_window("main").unwrap();
                if window.is_visible().unwrap() {
                    window.hide().unwrap();
                } else {
                    window.show().unwrap();
                    window.set_focus().unwrap();
                }
            })?;

            // ⌘ + ⇧ + V → mini popup
            let app_handle2 = app.handle().clone();
            let last_toggle2 = Arc::new(Mutex::new(Instant::now() - Duration::from_secs(1)));
            let shortcut_mini = Shortcut::new(Some(Modifiers::META | Modifiers::SHIFT), Code::KeyV);
            app.global_shortcut().on_shortcut(shortcut_mini, move |_app, _shortcut, event| {
                if event.state() != ShortcutState::Pressed { return; }
                let mut last = last_toggle2.lock().unwrap();
                if last.elapsed() < Duration::from_millis(300) { return; }
                *last = Instant::now();

                if let Some(mini) = app_handle2.get_webview_window("mini") {
                    if mini.is_visible().unwrap() {
                        mini.hide().unwrap();
                    } else {
                        open_mini(&app_handle2);
                    }
                }
            })?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}