import { useEffect, type ReactNode } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BarChart3, Library, Search, Settings } from 'lucide-react'
import { LibraryPage } from './pages/LibraryPage'
import { SearchPage } from './pages/SearchPage'
import { BookDetailPage } from './pages/BookDetailPage'
import { StatsPage } from './pages/StatsPage'
import { SettingsPage } from './pages/SettingsPage'
import { applyTheme, getSetting, getTheme } from './db/settings'
import i18n from './i18n'

const navItems = [
  { to: '/', label: 'Biblioteca', icon: Library, end: true },
  { to: '/search', label: 'Buscar', icon: Search, end: false },
  { to: '/stats', label: 'Datos', icon: BarChart3, end: false },
  { to: '/settings', label: 'Ajustes', icon: Settings, end: false },
]

function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-full flex-col">
      <main className="flex-1 px-5 pb-24 pt-7">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="mx-auto flex max-w-lg">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <li key={to} className="flex-1">
              <NavLink to={to} end={end} className="block">
                {({ isActive }) => (
                  <span
                    className={[
                      'flex min-h-14 flex-col items-center justify-center gap-1 text-[10.5px] uppercase tracking-[0.09em] transition-colors',
                      isActive ? 'text-terracotta' : 'text-ink-muted',
                    ].join(' ')}
                  >
                    <Icon size={18} strokeWidth={isActive ? 2 : 1.6} aria-hidden />
                    {t(label)}
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

export default function App() {
  useEffect(() => {
    void getTheme().then(applyTheme)
    void getSetting('language', 'es').then((lang) => {
      void i18n.changeLanguage(lang)
      document.documentElement.lang = lang
    })
  }, [])

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<LibraryPage />} />
        <Route path="/book/:id" element={<BookDetailPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </AppShell>
  )
}
