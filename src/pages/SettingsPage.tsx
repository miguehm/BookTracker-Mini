import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { exportLibrary, importLibrary } from '@/db/books'
import { applyTheme, getSetting, getTheme, setSetting, setTheme, type ThemeMode } from '@/db/settings'

const THEMES: Array<{ value: ThemeMode; label: string }> = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
]

export function SettingsPage() {
  const [theme, setThemeState] = useState<ThemeMode>('system')
  const [notice, setNotice] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const profileName = useLiveQuery(() => getSetting('profileName', ''), [])
  const [nameDraft, setNameDraft] = useState('')
  const googleKey = useLiveQuery(() => getSetting('googleApiKey', ''), [])
  const [keyDraft, setKeyDraft] = useState('')

  useEffect(() => {
    void getTheme().then((mode) => {
      setThemeState(mode)
      applyTheme(mode)
    })
  }, [])

  useEffect(() => {
    if (profileName !== undefined) setNameDraft(profileName)
  }, [profileName])

  useEffect(() => {
    if (googleKey !== undefined) setKeyDraft(googleKey)
  }, [googleKey])

  async function handleExport() {
    const json = await exportLibrary()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `BookTracker_backup_${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Biblioteca exportada')
  }

  async function handleImport(file: File) {
    try {
      const result = await importLibrary(await file.text())
      setNotice(`Importados ${result.imported} libros${result.skipped ? `, ${result.skipped} descartados` : ''}`)
    } catch {
      setNotice('El archivo no tiene el formato esperado')
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-semibold">Ajustes</h1>

      <section>
        <h2 className="mb-2 text-sm text-ink-muted">Tema</h2>
        <div className="flex gap-2">
          {THEMES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={theme === value}
              onClick={() => {
                setThemeState(value)
                void setTheme(value)
              }}
              className={[
                'flex-1 rounded-lg border px-3 py-2 text-sm',
                theme === value ? 'border-terracotta bg-arena/50' : 'border-line bg-surface',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <label htmlFor="profile-name" className="mb-2 block text-sm text-ink-muted">
          Tu nombre
        </label>
        <input
          id="profile-name"
          value={nameDraft}
          onChange={(event) => setNameDraft(event.target.value)}
          onBlur={() => void setSetting('profileName', nameDraft.trim())}
          placeholder="Cómo quieres que te llame la app"
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
        />
      </section>

      <section>
        <label htmlFor="google-key" className="mb-2 block text-sm text-ink-muted">
          Google Books — API key (opcional)
        </label>
        <input
          id="google-key"
          value={keyDraft}
          onChange={(event) => setKeyDraft(event.target.value)}
          onBlur={() => void setSetting('googleApiKey', keyDraft.trim())}
          placeholder="Sin clave, Google puede responder 429"
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
        />
        <p className="mt-1 text-xs text-ink-muted">
          Gratis en Google Cloud Console. Solo se guarda en este dispositivo.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm text-ink-muted">Datos</h2>
        <button
          type="button"
          onClick={() => void handleExport()}
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-left text-sm"
        >
          Exportar biblioteca (JSON)
        </button>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-left text-sm"
        >
          Importar biblioteca
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          aria-label="Importar biblioteca"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void handleImport(file)
            event.target.value = ''
          }}
        />
      </section>

      {notice && <p className="rounded-lg bg-arena/40 px-3 py-2 text-sm">{notice}</p>}

      <p className="text-xs text-ink-muted">
        BookTracker guarda todo en este dispositivo. Nada sale de aquí salvo las búsquedas a las
        tres APIs públicas.
      </p>
    </div>
  )
}
