// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::Manager;
use std::process::{Command, Child};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use std::thread;

static BACKEND_PROCESS: std::sync::OnceLock<Arc<Mutex<Option<Child>>>> = std::sync::OnceLock::new();

fn get_backend_process() -> Arc<Mutex<Option<Child>>> {
  BACKEND_PROCESS
    .get_or_init(|| Arc::new(Mutex::new(None)))
    .clone()
}

fn find_node_exe() -> Option<String> {
  // Intentar encontrar node.exe en rutas comunes
  let common_paths = vec![
    "C:\\Program Files\\nodejs\\node.exe",
    "C:\\Program Files (x86)\\nodejs\\node.exe",
    "node.exe", // Buscar en PATH
  ];
  
  for path in common_paths {
    if std::path::Path::new(path).exists() {
      return Some(path.to_string());
    }
  }
  
  // Usar "node" (si está en PATH)
  match Command::new("node").arg("--version").output() {
    Ok(_) => Some("node".to_string()),
    Err(_) => None,
  }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      // Lanzar backend
      let resources_path = app.path().resource_dir().ok();
      let backend_path = resources_path
        .map(|path| path.join("backend").join("dist").join("index.js"));
      
      if let Some(backend_js) = backend_path {
        if backend_js.exists() {
          println!("🚀 Lanzando backend desde: {:?}", backend_js);
          
          #[cfg(target_os = "windows")]
          {
            if let Some(node_exe) = find_node_exe() {
              let backend_dir = backend_js.parent().unwrap();
            
              // Crear carpeta data si no existe
              let data_dir = backend_dir.join("data");
              let _ = std::fs::create_dir_all(&data_dir);
            
              let backend_process = Command::new(&node_exe)
                .arg("dist/index.js")
                .current_dir(&backend_dir)
                .stdout(std::process::Stdio::piped())
                .stderr(std::process::Stdio::piped())
                .spawn();
            
              match backend_process {
                Ok(child) => {
                  // Almacenar el proceso para matarlo al cerrar
                  if let Ok(mut bp) = get_backend_process().lock() {
                    *bp = Some(child);
                  }
                  println!("✅ Backend lanzado desde: {:?}", backend_dir);
              
                  // Esperar a que el backend esté listo
                  thread::sleep(Duration::from_secs(5));
                }
                Err(e) => {
                  eprintln!("❌ Error al lanzar backend: {}", e);
                }
              }
            } else {
              eprintln!("❌ No se encontró node.exe en PATH");
            }
          }
        }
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
