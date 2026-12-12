import { afterEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import i18n from '@/i18n'
import { SettingsPage } from './SettingsPage'

function renderSettings() {
  return render(
    <MemoryRouter>
      <SettingsPage />
    </MemoryRouter>,
  )
}

afterEach(async () => {
  await i18n.changeLanguage('es')
  document.documentElement.lang = 'es'
})

describe('SettingsPage idioma', () => {
  it('cambia la interfaz a inglés y vuelve a español', async () => {
    renderSettings()

    expect(await screen.findByRole('heading', { name: 'Ajustes' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'English' }))

    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByText('Theme')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Español' }))

    expect(await screen.findByRole('heading', { name: 'Ajustes' })).toBeInTheDocument()
  })
})
