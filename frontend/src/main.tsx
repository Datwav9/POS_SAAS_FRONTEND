import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Initialize Tauri if running in desktop mode
if (typeof window !== 'undefined' && (window as any).__TAURI__) {
  console.log('🚀 Running in Tauri mode (Desktop)');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
