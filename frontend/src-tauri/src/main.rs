// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::Manager;
use std::process::{Command, Child};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use std::thread;
use std::path::Path;
use std::fs;

static BACKEND_PROCESS: std::sync::OnceLock<Arc<Mutex<Option<Child>>>> = std::sync::OnceLock::new();

fn get_backend_process() -> Arc<Mutex<Option<Child>>> {
  BACKEND_PROCESS
    .get_or_init(|| Arc::new(Mutex::new(None)))
    .clone()
}

fn extract_node_modules(backend_root: &Path) -> bool {
  let zip_path = backend_root.join("node_modules.zip");
  let node_modules_path = backend_root.join("node_modules");
  
  println!("🔍 Verificando node_modules en: {:?}", node_modules_path);
  
  if node_modules_path.exists() {
    println!("✅ node_modules ya existe, omitiendo extracción");
    return true;
  }
  
  println!("🔍 Buscando node_modules.zip en: {:?}", zip_path);
  
  if !zip_path.exists() {
    eprintln!("❌ CRÍTICO: node_modules.zip NO ENCONTRADO");
    eprintln!("   Ubicación esperada: {:?}", zip_path);
    eprintln!("   Contenido de {:?}:", backend_root);
    if let Ok(entries) = fs::read_dir(&backend_root) {
      for entry in entries.flatten() {
        if let Ok(metadata) = entry.metadata() {
          let size = metadata.len();
          eprintln!("     - {:?} ({} bytes)", entry.file_name(), size);
        }
      }
    }
    return false;
  }
  
  let zip_size = fs::metadata(&zip_path)
    .ok()
    .map(|m| m.len() / (1024 * 1024))
    .unwrap_or(0);
  
  println!("📦 Encontrado node_modules.zip ({} MB)", zip_size);
  
  // Intentar crear carpeta destino
  if let Err(e) = fs::create_dir_all(&node_modules_path) {
    eprintln!("❌ No se pudo crear carpeta node_modules: {}", e);
    return false;
  }
  
  println!("🔄 Extrayendo...");
  
  #[cfg(target_os = "windows")]
  {
    let extract_cmd = format!(
      "Expand-Archive -Path '{}' -DestinationPath '{}' -Force",
      zip_path.display(),
      node_modules_path.display()
    );
    
    for attempt in 1..=3 {
      println!("   Intento {} de 3...", attempt);
      
      match Command::new("powershell")
        .args(&["-NoProfile", "-Command", &extract_cmd])
        .output()
      {
        Ok(output) => {
          if output.status.success() {
            // Verificar que se extrajo correctamente
            if fs::read_dir(&node_modules_path).is_ok() {
              println!("✅ node_modules extraído correctamente en intento {}", attempt);
              return true;
            } else {
              eprintln!("⚠️ Extracción pareció exitosa pero carpeta está vacía");
              continue;
            }
          } else {
            let stderr = String::from_utf8_lossy(&output.stderr);
            eprintln!("❌ Error en PowerShell (intento {}): {}", attempt, stderr);
            
            if attempt < 3 {
              thread::sleep(Duration::from_secs(2));
            }
            continue;
          }
        }
        Err(e) => {
          eprintln!("❌ No se pudo ejecutar PowerShell (intento {}): {}", attempt, e);
          if attempt < 3 {
            thread::sleep(Duration::from_secs(2));
          }
          continue;
        }
      }
    }
    
    eprintln!("❌ Falló extracción después de 3 intentos");
    return false;
  }

  #[cfg(not(target_os = "windows"))]
  {
    let extract_cmd = vec![
      "unzip",
      "-q",
      "-o",
      zip_path.to_str().unwrap_or(""),
      "-d",
      node_modules_path.to_str().unwrap_or("")
    ];
    
    for attempt in 1..=3 {
      println!("   Intento {} de 3...", attempt);
      
      match Command::new("unzip")
        .args(&extract_cmd[1..])
        .output()
      {
        Ok(output) => {
          if output.status.success() {
            if fs::read_dir(&node_modules_path).is_ok() {
              println!("✅ node_modules extraído correctamente en intento {}", attempt);
              return true;
            } else {
              eprintln!("⚠️ Extracción pareció exitosa pero carpeta está vacía");
              continue;
            }
          } else {
            let stderr = String::from_utf8_lossy(&output.stderr);
            eprintln!("❌ Error en unzip (intento {}): {}", attempt, stderr);
            if attempt < 3 {
              thread::sleep(Duration::from_secs(2));
            }
            continue;
          }
        }
        Err(e) => {
          eprintln!("❌ No se pudo ejecutar unzip (intento {}): {}", attempt, e);
          if attempt < 3 {
            thread::sleep(Duration::from_secs(2));
          }
          continue;
        }
      }
    }
    
    eprintln!("❌ Falló extracción después de 3 intentos");
    return false;
  }
}

fn find_and_start_backend(backend_dir: &std::path::Path) -> bool {
  #[cfg(target_os = "windows")]
  {
    // Intentar con cmd.exe que busca node.exe en PATH
    let backend_process = Command::new("cmd.exe")
      .args(&["/c", "node", "dist/index.js"])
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
      let backend_path = resources_path
        .map(|path| path.join("backend").join("dist").join("index.js"));
      
      if let Some(backend_js) = backend_path {
        if backend_js.exists() {
          println!("🚀 Encontrado backend en: {:?}", backend_js);
          
          // Subir dos niveles: dist/index.js → dist/ → backend/
          if let Some(backend_root) = backend_js.parent().and_then(|p| p.parent()) {
            // Crear carpeta data si no existe
            let data_dir = backend_root.join("data");
            let _ = std::fs::create_dir_all(&data_dir);
            
              // Extraer node_modules.zip si es necesario
              if !extract_node_modules(&backend_root) {
                eprintln!("⚠️ No se pudo extraer node_modules");
              }
            
              // Intentar lanzar el backend desde la raíz del backend
              if !find_and_start_backend(&backend_root) {
                eprintln!("⚠️  No se pudo lanzar el backend automáticamente");
                eprintln!("⚠️  Verifica que Node.js esté instalado y en PATH");
              }
          }
        } else {
          eprintln!("❌ Backend no encontrado en: {:?}", backend_js);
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
