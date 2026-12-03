import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { applyTheme, readTheme } from './lib/theme'

// Kayıtlı tema tercihi ilk çizimden önce uygulanır (yanıp sönme olmasın).
applyTheme(readTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
