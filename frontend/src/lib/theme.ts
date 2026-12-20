import { useSyncExternalStore } from "react"

export type Theme = "dark" | "light"

const listeners = new Set<() => void>()
const read = (): Theme => (document.documentElement.classList.contains("light") ? "light" : "dark")

export function setTheme(theme: Theme) {
  document.documentElement.classList.toggle("light", theme === "light")
  try {
    localStorage.setItem("theme", theme)
  } catch {
    // Storage can be blocked; the theme still applies for this visit.
  }
  listeners.forEach((notify) => notify())
}

export function useTheme(): Theme {
  return useSyncExternalStore((notify) => {
    listeners.add(notify)
    return () => listeners.delete(notify)
  }, read)
}

/** Resolved value of a CSS variable, for canvas drawing and the styleguide. */
export function tokenValue(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim()
}
