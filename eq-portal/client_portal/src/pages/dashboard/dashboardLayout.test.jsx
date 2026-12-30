import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

const authState = vi.hoisted(() => ({
  user: { username: 'ana', rol: 'admin' },
  logout: vi.fn(),
}))
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ user: authState.user, logout: authState.logout }),
}))

import SideBar from './SideBar'
import DashboardTabs from './DashBoardTabs'
import DashboardLayout from './Dashboard'

/**
 * Pruebas de caja blanca de la navegación del dashboard:
 * SideBar (según rol, dropdown institucional, logout), DashboardTabs
 * (pestañas por rol) y el layout que renderiza Sidebar + BreadCrumb + Outlet.
 */
function renderSidebar(initialPath = '/dashboard/estadisticas') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/dashboard/*" element={<SideBar />} />
        <Route path="/login" element={<div>Ruta login</div>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('SideBar', () => {
  beforeEach(() => {
    authState.user = { username: 'ana', rol: 'admin' }
    authState.logout.mockClear()
  })

  it('como admin muestra Usuarios e Institucional desplegable', () => {
    renderSidebar()
    expect(screen.getByRole('link', { name: /Usuarios/i })).toBeInTheDocument()
    expect(screen.getByText('ana')).toBeInTheDocument()
    expect(screen.getByText('Administrador')).toBeInTheDocument()
    expect(screen.getByText('A')).toBeInTheDocument()

    const botonInstitucional = screen.getByRole('button', { name: /Institucional/i })
    expect(screen.queryByRole('link', { name: 'Departamentos' })).toBeNull()
    fireEvent.click(botonInstitucional)
    expect(screen.getByRole('link', { name: 'Departamentos' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Centros de Desarrollo' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Consejo de Dirección' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Miembros FEU' })).toBeInTheDocument()

    // Segundo clic cierra el desplegable.
    fireEvent.click(botonInstitucional)
    expect(screen.queryByRole('link', { name: 'Departamentos' })).toBeNull()
  })

  it('como editor oculta Usuarios e Institucional', () => {
    authState.user = { username: 'luis', rol: 'editor' }
    renderSidebar()
    expect(screen.queryByRole('link', { name: /Usuarios/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /Institucional/i })).toBeNull()
    expect(screen.getByText('Editor')).toBeInTheDocument()
    expect(screen.getByText('L')).toBeInTheDocument()
  })

  it('sin usuario usa valores por defecto', () => {
    authState.user = null
    renderSidebar()
    expect(screen.getByText('Usuario')).toBeInTheDocument()
    expect(screen.getByText('U')).toBeInTheDocument()
    expect(screen.getByText('Editor')).toBeInTheDocument()
  })

  it('Cerrar Sesión ejecuta logout y navega al login', async () => {
    renderSidebar()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar Sesión' }))
    expect(authState.logout).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByText('Ruta login')).toBeInTheDocument())
  })
})

describe('DashboardTabs', () => {
  beforeEach(() => {
    authState.user = { username: 'ana', rol: 'admin' }
  })

  it('como admin muestra todas las pestañas y notifica cambios', () => {
    const onChangeVista = vi.fn()
    render(<DashboardTabs vistaActual="noticias" onChangeVista={onChangeVista} />)

    const editores = screen.getByRole('button', { name: 'Gestionar Editores' })
    const admins = screen.getByRole('button', { name: 'Gestionar Administradores' })
    const noticias = screen.getByRole('button', { name: 'Noticias' })
    const eventos = screen.getByRole('button', { name: 'Eventos' })
    expect(noticias).toHaveClass('activo')
    expect(eventos).not.toHaveClass('activo')

    fireEvent.click(editores)
    expect(onChangeVista).toHaveBeenCalledWith('editores')
    fireEvent.click(admins)
    expect(onChangeVista).toHaveBeenCalledWith('admins')
    fireEvent.click(eventos)
    expect(onChangeVista).toHaveBeenCalledWith('eventos')
  })

  it('como editor solo muestra Noticias y Eventos', () => {
    authState.user = { username: 'luis', rol: 'editor' }
    const onChangeVista = vi.fn()
    render(<DashboardTabs vistaActual="eventos" onChangeVista={onChangeVista} />)
    expect(screen.queryByRole('button', { name: 'Gestionar Editores' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Eventos' })).toHaveClass('activo')
    fireEvent.click(screen.getByRole('button', { name: 'Noticias' }))
    expect(onChangeVista).toHaveBeenCalledWith('noticias')
  })
})

describe('DashboardLayout', () => {
  it('renderiza SideBar, BreadCrumb y el contenido anidado (Outlet)', () => {
    authState.user = { username: 'ana', rol: 'admin' }
    render(
      <MemoryRouter initialEntries={['/dashboard/estadisticas']}>
        <Routes>
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route path="estadisticas" element={<div>Contenido anidado</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Contenido anidado')).toBeInTheDocument()
    expect(screen.getByText('Estadísticas')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cerrar Sesión' })).toBeInTheDocument()
  })
})
