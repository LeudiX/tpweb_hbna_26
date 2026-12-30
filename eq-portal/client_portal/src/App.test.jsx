import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./services/statsService', () => ({
  obtenerEstadisticas: vi.fn().mockResolvedValue({
    kpis: { total_noticias: 1, total_eventos: 1, total_usuarios: 1 },
    noticias_por_mes: [],
    usuarios_pastel: [],
    proximos_eventos: [],
  }),
}))
vi.mock('./services/noticiaService', () => ({
  obtenerNoticias: vi.fn().mockResolvedValue({
    noticias: [],
    haySiguiente: false,
    hayAnterior: false,
  }),
  obtenerNoticiaPorId: vi.fn(),
}))

import App from './App'

function irA(path) {
  window.history.pushState({}, '', path)
}

/**
 * Pruebas de caja blanca de App.jsx.
 * Se cubren: layout público (Navbar/Footer según ruta), rutas protegidas
 * (redirección a login sin usuario y por rol) y ruta 404.
 */
describe('App - enrutamiento y rutas protegidas', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    window.history.pushState({}, '', '/')
  })

  it('oculta Navbar/Footer en /login y muestra el formulario de acceso', async () => {
    irA('/login')
    render(<App />)
    expect(await screen.findByText('Accede a tu cuenta')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Buzón de sugerencias' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Facultad' })).toBeNull()
  })

  it('muestra Navbar/Footer y 404 en rutas desconocidas', async () => {
    irA('/ruta-inexistente')
    render(<App />)
    expect(await screen.findByText('Página no encontrada')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Facultad' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Buzón de sugerencias' })).toBeInTheDocument()
  })

  it('redirige a login al intentar entrar al dashboard sin sesión', async () => {
    irA('/dashboard/estadisticas')
    render(<App />)
    expect(await screen.findByText('Accede a tu cuenta')).toBeInTheDocument()
    expect(screen.queryByText('Gestión de Usuarios')).toBeNull()
  })

  it('permite a un admin ver el dashboard y oculta el layout público', async () => {
    localStorage.setItem('access_token', 'token')
    localStorage.setItem(
      'user_data',
      JSON.stringify({ username: 'ana', rol: 'admin' })
    )
    irA('/dashboard/estadisticas')
    render(<App />)
    expect(await screen.findByText('ana')).toBeInTheDocument()
    expect(await screen.findByText('Total de noticias')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Buzón de sugerencias' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Facultad' })).toBeNull()
  })

  it('redirige a estadísticas si un editor intenta entrar a usuarios', async () => {
    localStorage.setItem('access_token', 'token')
    localStorage.setItem(
      'user_data',
      JSON.stringify({ username: 'luis', rol: 'editor' })
    )
    irA('/dashboard/usuarios')
    render(<App />)
    await waitFor(() =>
      expect(screen.queryByText('Gestión de Usuarios')).toBeNull()
    )
    expect(await screen.findByText('Total de noticias')).toBeInTheDocument()
  })
})
