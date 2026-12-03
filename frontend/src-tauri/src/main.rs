// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::Manager;
use std::process::{Command, Child};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use std::thread;
use std::env;

static BACKEND_PROCESS: std::sync::OnceLock<Arc<Mutex<Option<Child>>>> = std::sync::OnceLock::new();

fn get_backend_process() -> Arc<Mutex<Option<Child>>> {
  BACKEND_PROCESS
    .get_or_init(|| Arc::new(Mutex::new(None)))
    .clone()
}

fn find_and_start_backend(backend_dir: &std::path::Path) -> bool {
  #[cfg(target_os = "windows")]
  {
    // Lanzar backend.exe compilado con pkg
    let backend_exe = backend_dir.join("backend.exe");
    
    if !backend_exe.exists() {
      eprintln!("❌ backend.exe no encontrado en: {:?}", backend_exe);
      return false;
    }

    let backend_process = Command::new(&backend_exe)
      .current_dir(backend_dir)
      .stdout(std::process::Stdio::piped())
      .stderr(std::process::Stdio::piped())
      .spawn();

    match backend_process {
      Ok(child) => {
        if let Ok(mut bp) = get_backend_process().lock() {
          *bp = Some(child);
        }
        println!("✅ Backend lanzado desde: {:?}", backend_exe);
        // Esperar a que el backend esté listo
        thread::sleep(Duration::from_secs(3));
        return true;
      }
      Err(e) => {
        eprintln!("❌ Error al lanzar backend: {}", e);
        return false;
      }
    }
  }

  #[cfg(not(target_os = "windows"))]
  {
    // Para Linux/Mac: usar node dist/index.js
    let backend_process = Command::new("node")
      .arg("dist/index.js")
      .current_dir(backend_dir)
      .stdout(std::process::Stdio::piped())
      .stderr(std::process::Stdio::piped())
      .spawn();

    match backend_process {
      Ok(child) => {
        if let Ok(mut bp) = get_backend_process().lock() {
          *bp = Some(child);
        }
        println!("✅ Backend lanzado desde: {:?}", backend_dir);
        thread::sleep(Duration::from_secs(3));
        return true;
      }
      Err(e) => {
        eprintln!("❌ Error al lanzar backend: {}", e);
        return false;
      }
    }
  }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      // Lanzar backend
      let resources_path = app.path().resource_dir().ok();
      let backend_exe = resources_path
        .map(|path| path.join("backend").join("backend.exe"));
      
      if let Some(backend) = backend_exe {
        if backend.exists() {
          println!("🚀 Encontrado backend en: {:?}", backend);
          
          if let Some(backend_dir) = backend.parent() {
            // Crear carpeta data si no existe
            let data_dir = backend_dir.join("data");
            let _ = std::fs::create_dir_all(&data_dir);
            
            // Intentar lanzar el backend
            if !find_and_start_backend(backend_dir) {
              eprintln!("⚠️  No se pudo lanzar el backend automáticamente");
              eprintln!("⚠️  Verifica que backend.exe esté en la carpeta resources/backend/");
            }
          }
        } else {
          eprintln!("❌ Backend no encontrado en: {:?}", backend);
        }
      } else {
        eprintln!("❌ No se pudo determinar la ruta de recursos");
      }

      #[cfg(debug_assertions)]
      {
        let main_window = app.get_webview_window("main").unwrap();
        let _ = main_window.open_devtools();
      }
      Ok(())
    })
    .on_window_event(|_window, event| {
      if let tauri::WindowEvent::CloseRequested { .. } = event {
        // Matar el backend al cerrar
        if let Ok(mut child) = get_backend_process().lock() {
          if let Some(mut process) = child.take() {
            let _ = process.kill();
            println!("✅ Backend detenido");
          }
        }
      }
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

#[cfg(not(mobile))]
fn main() {
  run();
}
