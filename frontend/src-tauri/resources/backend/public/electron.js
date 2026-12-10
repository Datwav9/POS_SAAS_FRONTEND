const { app, BrowserWindow } = require("electron");
const path = require("path");
const express = require("express");
const http = require("http");
const fs = require("fs");

let mainWindow;
let server;

const isDev = process.env.NODE_ENV === "development" || !app.isPackaged;

async function startBackendServer() {
  return new Promise((resolve, reject) => {
    try {
      // Cargar el backend directamente
      const backendModule = require(path.join(__dirname, "..", "dist", "index.js"));
      
      console.log("[Backend] ✅ Backend module loaded successfully");
      resolve();
    } catch (err) {
      console.error("[Backend] Error loading module:", err);
      reject(err);
    }
  });
}

function startFrontendServer() {
  return new Promise((resolve, reject) => {
    if (isDev) {
      resolve();
      return;
    }

    try {
      const expressApp = express();
      const frontendPath = path.join(app.getAppPath(), "frontend", "dist");

      console.log("[Frontend] Path:", frontendPath);

      expressApp.use(express.static(frontendPath));
      expressApp.use((req, res) => {
        res.sendFile(path.join(frontendPath, "index.html"));
      });

      const frontendServer = http.createServer(expressApp);
      frontendServer.listen(3001, "127.0.0.1", () => {
        console.log("[Frontend] ✅ Running on http://localhost:3001");
        resolve();
      });

      frontendServer.on("error", (err) => {
        console.error("[Frontend] Error:", err);
        reject(err);
      });
    } catch (err) {
      console.error("[Frontend] Error:", err);
      reject(err);
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1920,
    height: 1080,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  const startUrl = isDev ? "http://localhost:5173" : "http://localhost:3001";

  mainWindow.loadURL(startUrl).catch((err) => {
    console.error("[Frontend] Load error:", err);
  });

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.on("ready", async () => {
  try {
    console.log("[App] Starting...");
    await startBackendServer();
    await startFrontendServer();
    createWindow();
  } catch (err) {
    console.error("[App] Fatal error:", err);
    app.quit();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (mainWindow === null) {
    createWindow();
  }
});
