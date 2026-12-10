#!/usr/bin/env node

/**
 * Script para reparar dependencias faltantes cuando se extrae desde ZIP
 * Se ejecuta automáticamente si detecta archivos corrompidos o faltantes
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const NODE_MODULES = path.join(__dirname, 'node_modules');
const PACKAGE_JSON = path.join(__dirname, 'package.json');

function checkCriticalFiles() {
  const criticalFiles = [
    'googleapis/build/src/index.js',
    'typeorm/index.js',
    'express/index.js',
  ];

  for (const file of criticalFiles) {
    const filePath = path.join(NODE_MODULES, file);
    if (!fs.existsSync(filePath)) {
      console.warn(`⚠️  Archivo crítico faltante: ${file}`);
      return false;
    }
  }
  return true;
}

function repairDependencies() {
  try {
    console.log('🔧 Reparando dependencias...');
    
    // Limpiar node_modules corrupto si es necesario
    if (fs.existsSync(NODE_MODULES)) {
      console.log('🧹 Limpiando node_modules...');
      execSync('npm ci --prefer-offline --no-audit', {
        cwd: __dirname,
        stdio: 'inherit',
        shell: true
      });
    } else {
      console.log('📦 Instalando dependencias...');
      execSync('npm install', {
        cwd: __dirname,
        stdio: 'inherit',
        shell: true
      });
    }
    
    console.log('✅ Dependencias reparadas correctamente');
    return true;
  } catch (error) {
    console.error('❌ Error al reparar dependencias:', error.message);
    return false;
  }
}

function main() {
  if (!checkCriticalFiles()) {
    console.log('\n⚠️  Dependencias detectadas como incompletas o corruptas\n');
    
    if (!repairDependencies()) {
      console.error('\n❌ No se pudieron reparar las dependencias automáticamente');
      process.exit(1);
    }
  } else {
    console.log('✅ Todas las dependencias están correctas');
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  main();
}

module.exports = { checkCriticalFiles, repairDependencies };
