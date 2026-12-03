// Açık / koyu / sistem tema tercihi.
// <html data-theme="light|dark"> özniteliği CSS'teki token'ları değiştirir; "system" iken öznitelik yoktur.
// Tercih sadece bu tarayıcıda saklanır (localStorage); erişilemezse sistem teması kullanılır.

export type ThemePreference = 'system' | 'light' | 'dark'

const storageKey = 'fixtrack.theme'

export function readTheme(): ThemePreference {
  try {
    const value = localStorage.getItem(storageKey)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

export function applyTheme(theme: ThemePreference) {
  const root = document.documentElement
  if (theme === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', theme)
  try {
    if (theme === 'system') localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, theme)
  } catch {
    // Depolama kapalıysa tercih sadece bu oturumda geçerli olur.
  }
}
