import { useEffect, useState } from 'react'
import { applyTheme, getTheme } from '../theme'

/**
 * Two-option switch: ☀️ Day | 🌙 Night.
 * The highlighted side is the mode that is ON right now. Clicking a side turns that mode on.
 * floating=true pins it to the top-right corner (used on the landing page).
 */
export default function ThemeToggle({ floating = false }) {
  const [theme, setTheme] = useState(getTheme())

  useEffect(() => {
    const sync = () => setTheme(getTheme())
    window.addEventListener('theme-change', sync)
    return () => window.removeEventListener('theme-change', sync)
  }, [])

  return (
    <div className={`themeseg ${floating ? 'floating' : ''}`} role="group" aria-label="Day or night mode">
      <button type="button" className={theme === 'light' ? 'on' : ''} aria-pressed={theme === 'light'}
        onClick={() => applyTheme('light')} title="Day mode">☀️ Day</button>
      <button type="button" className={theme === 'dark' ? 'on' : ''} aria-pressed={theme === 'dark'}
        onClick={() => applyTheme('dark')} title="Night mode">🌙 Night</button>
    </div>
  )
}
