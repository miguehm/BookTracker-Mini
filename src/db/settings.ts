import { db } from './schema'

export type ThemeMode = 'system' | 'light' | 'dark'

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key)
  return row === undefined ? fallback : (row.value as T)
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value })
}

export async function getTheme(): Promise<ThemeMode> {
  return getSetting<ThemeMode>('theme', 'system')
}

export function applyTheme(mode: ThemeMode): void {
  const root = document.documentElement
  if (mode === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', mode)
}

export async function setTheme(mode: ThemeMode): Promise<void> {
  await setSetting('theme', mode)
  applyTheme(mode)
}
