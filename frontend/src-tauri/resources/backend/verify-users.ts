#!/usr/bin/env node
/**
 * Script para verificar usuarios en la BD SQLite
 * Uso: npx ts-node verify-users.ts
 */

import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.env.USERPROFILE!, "AppData/Local/POS-SAAS/data/pos-saas.db");

try {
  console.log("🔍 Verificando BD SQLite...");
  console.log(`📍 Ruta: ${dbPath}`);
  
  const db = new Database(dbPath);
  
  // Verificar si la tabla users existe
  const tableExists = db.prepare(
    `SELECT name FROM sqlite_master WHERE type='table' AND name='users'`
  ).get();
  
  if (!tableExists) {
    console.log("❌ La tabla 'users' no existe aún");
    db.close();
    process.exit(0);
  }
  
  // Contar usuarios
  const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as any;
  console.log(`\n📊 Total de usuarios: ${userCount.count}`);
  
  if (userCount.count === 0) {
    console.log("⚠️  No hay usuarios en la BD. Debes ejecutar el seed:");
    console.log("   npx ts-node src/seeds/create-admin.ts\n");
  } else {
    // Listar usuarios
    console.log("\n👥 Usuarios registrados:");
    const users = db.prepare("SELECT id, email, fullName, role, isActive FROM users").all() as any[];
    users.forEach((user, i) => {
      const status = user.isActive ? "✅" : "❌";
      console.log(`   ${i + 1}. ${status} ${user.email} (${user.role}) - ${user.fullName}`);
    });
  }
  
  // Verificar admin específicamente
  const admin = db.prepare("SELECT * FROM users WHERE email = ?").get("admin@example.com") as any;
  if (admin) {
    console.log("\n✅ Usuario admin@example.com EXISTE");
    console.log(`   Rol: ${admin.role}`);
    console.log(`   Estado: ${admin.isActive ? "Activo" : "Inactivo"}`);
  } else {
    console.log("\n❌ Usuario admin@example.com NO EXISTE");
    console.log("   Debes crear el usuario ejecutando:");
    console.log("   npx ts-node src/seeds/create-admin.ts");
  }
  
  db.close();
  
} catch (error: any) {
  console.error("❌ Error:", error.message);
  console.log("\n💡 Posibles causas:");
  console.log("   1. La BD no existe aún");
  console.log("   2. El archivo está corrupto");
  console.log("   3. No tienes permisos para leer la BD");
}
