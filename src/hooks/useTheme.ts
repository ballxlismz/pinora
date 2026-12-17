import { useCallback, useEffect, useState } from 'react'

export type ThemeMode = 'light' | 'dark'
export type AestheticMode = 'glass' | 'paper'

const THEME_STORAGE_KEY = 'pinora.theme'
const AESTHETIC_STORAGE_KEY = 'pinora.aesthetic'

function readInitialTheme(): ThemeMode {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark'
  }
  if (typeof window === 'undefined') return 'light'
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') return saved
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function readInitialAesthetic(): AestheticMode {
  if (typeof document !== 'undefined' && document.documentElement.dataset.aesthetic === 'paper') {
    return 'paper'
  }
  if (typeof window === 'undefined') return 'glass'
  try {
    return window.localStorage.getItem(AESTHETIC_STORAGE_KEY) === 'paper' ? 'paper' : 'glass'
  } catch {
    return 'glass'
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme)
  const [aesthetic, setAesthetic] = useState<AestheticMode>(readInitialAesthetic)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.dataset.aesthetic = aesthetic
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
      window.localStorage.setItem(AESTHETIC_STORAGE_KEY, aesthetic)
    } catch {
      // Ignore storage quota/privacy restrictions
    }
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      if (aesthetic === 'paper') {
        meta.setAttribute('content', theme === 'dark' ? '#1C1917' : '#D97757')
      } else {
        meta.setAttribute('content', theme === 'dark' ? '#0e0b16' : '#7C3AED')
      }
    }
  }, [theme, aesthetic])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  const toggleAesthetic = useCallback(() => {
    setAesthetic((prev) => (prev === 'paper' ? 'glass' : 'paper'))
  }, [])

  return {
    theme,
    isDark: theme === 'dark',
    setTheme,
    toggleTheme,
    aesthetic,
    isPaper: aesthetic === 'paper',
    setAesthetic,
    toggleAesthetic,
  }
}
