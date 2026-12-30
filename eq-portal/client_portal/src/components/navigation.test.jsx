import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

const authState = vi.hoisted(() => ({ user: null }))
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: authState.user }),
}))

import BreadCrumb from './breadcumb/BreadCrumb'
import Navbar from './navbar/NavBar'

/**
 * Pruebas de caja blanca de BreadCrumb y Navbar.
 * Se cubren rutas anidadas, traducción de nombres, rutas desconocidas,
 * estado de sesión y apertura/cierre del menú móvil.
 */

describe('BreadCrumb', () => {
  it('oculta dashboard y muestra la página actual como texto plano', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/usuarios']}>
        <BreadCrumb />
      </MemoryRouter>
    )
    // "dashboard" no se muestra como miga.
    expect(screen.queryByText('dashboard')).toBeNull()
    // El último elemento es texto activo, no enlace.
    expect(screen.getByText('Usuarios')).toHaveClass('breadcrumb-active')
    expect(screen.queryByRole('link', { name: 'Usuarios' })).toBeNull()
    // Icono de inicio enlaza a estadísticas.
    expect(document.querySelector('.home-icon')).toHaveAttribute(
      'href',
      '/dashboard/estadisticas'
    )
  })

  it('muestra migas intermedias como enlaces y usa el nombre crudo si no se traduce', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/noticias/crear']}>
        <BreadCrumb />
      </MemoryRouter>
    )
    const linkNoticias = screen.getByRole('link', { name: 'Noticias' })
    expect(linkNoticias).toHaveAttribute('href', '/dashboard/noticias')
    // Ruta desconocida "crear" se muestra tal cual y en estado activo.
    expect(screen.getByText('crear')).toHaveClass('breadcrumb-active')
  })

  it('muestra nombre crudo en miga intermedia desconocida', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/desconocido/crear']}>
        <BreadCrumb />
      </MemoryRouter>
    )
    const enlace = screen.getByRole('link', { name: 'desconocido' })
    expect(enlace).toHaveAttribute('href', '/dashboard/desconocido')
    expect(screen.getByText('crear')).toHaveClass('breadcrumb-active')
  })

  it('muestra traducción de estadísticas y eventos', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/dashboard/estadisticas']}>
        <BreadCrumb />
      </MemoryRouter>
    )
    expect(screen.getByText('Estadísticas')).toBeInTheDocument()
    unmount()

    render(
      <MemoryRouter initialEntries={['/dashboard/eventos']}>
        <BreadCrumb />
      </MemoryRouter>
    )
    expect(screen.getByText('Eventos')).toBeInTheDocument()
  })
})

describe('Navbar', () => {
  beforeEach(() => {
    authState.user = null
  })

  it('muestra Iniciar sesión cuando no hay usuario y alterna el menú móvil', () => {
    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    )
    expect(screen.getByRole('link', { name: /Iniciar sesión/i })).toHaveAttribute(
      'href',
      '/login'
    )

    const boton = screen.getByRole('button', { name: 'Abrir menú' })
    const menu = document.querySelector('.menu-navegacion')
    expect(menu).not.toHaveClass('abierto')
    fireEvent.click(boton)
    expect(menu).toHaveClass('abierto')
    // Clic en un enlace del menú lo cierra.
    fireEvent.click(screen.getByRole('link', { name: 'Noticias' }))
    expect(menu).not.toHaveClass('abierto')
  })

  it('muestra Panel cuando el usuario está logueado', () => {
    authState.user = { username: 'ana', rol: 'admin' }
    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    )
    expect(screen.getByRole('link', { name: 'Panel' })).toHaveAttribute(
      'href',
      '/dashboard'
    )
    expect(screen.queryByRole('link', { name: /Iniciar sesión/i })).toBeNull()
  })
})
