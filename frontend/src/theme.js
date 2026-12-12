// Day / night theme. Saved in localStorage, applied as <html data-theme="light|dark">.
const KEY = 'theme'

export const getTheme = () => (localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light')

export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme)
  localStorage.setItem(KEY, theme)
  window.dispatchEvent(new Event('theme-change'))
}

export const toggleTheme = () => applyTheme(getTheme() === 'dark' ? 'light' : 'dark')

// Apply the saved theme immediately, before React renders (no flash of the wrong theme).
document.documentElement.setAttribute('data-theme', getTheme())
