import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { exportLibrary, importLibrary } from '@/db/books'
import { applyTheme, getSetting, getTheme, setSetting, setTheme, type ThemeMode } from '@/db/settings'

const THEMES: Array<{ value: ThemeMode; label: string }> = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
]

export function SettingsPage() {
  const { t, i18n } = useTranslation()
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

  async function changeLanguage(lang: 'es' | 'en') {
    await setSetting('language', lang)
    await i18n.changeLanguage(lang)
    document.documentElement.lang = lang
    setNotice(null)
  }

  async function handleExport() {
    const json = await exportLibrary()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `BookTracker_backup_${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setNotice(t('Biblioteca exportada'))
  }

  async function handleImport(file: File) {
    try {
      const result = await importLibrary(await file.text())
      setNotice(
        result.skipped
          ? t('Importados {{count}} libros, {{skipped}} descartados', {
              count: result.imported,
              skipped: result.skipped,
            })
          : t('Importados {{count}} libros', { count: result.imported }),
      )
    } catch {
      setNotice(t('El archivo no tiene el formato esperado'))
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-semibold">{t('Ajustes')}</h1>

      <section>
        <h2 className="mb-2 text-sm text-ink-muted">{t('Tema')}</h2>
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
              {t(label)}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm text-ink-muted">{t('Idioma')}</h2>
        <div className="flex gap-2">
          {(
            [
              { value: 'es', label: 'Español' },
              { value: 'en', label: 'English' },
            ] as const
          ).map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={i18n.language === value}
              onClick={() => void changeLanguage(value)}
              className={[
                'flex-1 rounded-lg border px-3 py-2 text-sm',
                i18n.language === value ? 'border-terracotta bg-arena/50' : 'border-line bg-surface',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <label htmlFor="profile-name" className="mb-2 block text-sm text-ink-muted">
          {t('Tu nombre')}
        </label>
        <input
          id="profile-name"
          value={nameDraft}
          onChange={(event) => setNameDraft(event.target.value)}
          onBlur={() => void setSetting('profileName', nameDraft.trim())}
          placeholder={t('Cómo quieres que te llame la app')}
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
        />
      </section>

      <section>
        <label htmlFor="google-key" className="mb-2 block text-sm text-ink-muted">
          {t('Google Books — API key (opcional)')}
        </label>
        <input
          id="google-key"
          value={keyDraft}
          onChange={(event) => setKeyDraft(event.target.value)}
          onBlur={() => void setSetting('googleApiKey', keyDraft.trim())}
          placeholder={t('Sin clave, Google puede responder 429')}
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
        />
        <p className="mt-1 text-xs text-ink-muted">
          {t('Gratis en Google Cloud Console. Solo se guarda en este dispositivo.')}
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm text-ink-muted">{t('Datos y copias')}</h2>
        <button
          type="button"
          onClick={() => void handleExport()}
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-left text-sm"
        >
          {t('Exportar biblioteca (JSON)')}
        </button>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-left text-sm"
        >
          {t('Importar biblioteca')}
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
        {t(
          'BookTracker guarda todo en este dispositivo. Nada sale de aquí salvo las búsquedas a las tres APIs públicas.',
        )}
      </p>
    </div>
  )
}
