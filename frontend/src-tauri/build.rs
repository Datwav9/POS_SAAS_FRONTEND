fn main() {
  // Permitir que Tauri lea la carpeta resources/backend completa
  println!("cargo:rustc-env=TAURI_CONFIG_PATH=src-tauri/tauri.conf.json");
  
  // Asegurar que resources se incluyen en el empaquetado
  println!("cargo:rustc-cfg=resources_included");
  
  tauri_build::build()
}
