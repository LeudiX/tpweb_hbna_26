import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/noticiaService', () => ({
  obtenerNoticias: vi.fn(),
}))
// Se aísla la sección de extensión (tabla de terceros) para enfocar la prueba en Home.
vi.mock('../../components/Extensión/Extension', () => ({
  default: () => <div data-testid="extension-stub" />,
}))

import { obtenerNoticias } from '../../services/noticiaService'
import Home from './Home'

const noticia = {
  id: 1,
  titulo: 'Noticia FTI',
  contenido: 'Contenido de la noticia',
  fecha: '2026-10-24',
  imagen: '/img.jpg',
  enlace: '/noticias/1',
}

function renderHome() {
  return render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>
  )
}

/**
 * Pruebas de caja blanca de Home.
 * Se cubren los estados de carga, error, lista vacía y listado con paginación.
 */
describe('Home', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('muestra el estado de carga inicial', () => {
    obtenerNoticias.mockReturnValue(new Promise(() => {}))
    renderHome()
    expect(screen.getByText('Cargando...')).toBeInTheDocument()
  })

  it('renderiza noticias y permite paginar hacia adelante y atrás', async () => {
    obtenerNoticias.mockResolvedValue({
      noticias: [noticia],
      haySiguiente: true,
      hayAnterior: false,
    })
    renderHome()

    expect(await screen.findByText('Noticia FTI')).toBeInTheDocument()
    expect(screen.getByTestId('extension-stub')).toBeInTheDocument()
    expect(obtenerNoticias).toHaveBeenCalledWith(1)

    const anterior = screen.getByRole('button', { name: 'Página anterior' })
    const siguiente = screen.getByRole('button', { name: 'Página siguiente' })
    expect(anterior).toBeDisabled()
    expect(siguiente).not.toBeDisabled()

    // Al avanzar a la página 2 se vuelve a consultar el servicio.
    obtenerNoticias.mockResolvedValue({
      noticias: [noticia],
      haySiguiente: false,
      hayAnterior: true,
    })
    fireEvent.click(siguiente)
    await waitFor(() => expect(obtenerNoticias).toHaveBeenCalledWith(2))
    expect(await screen.findByText('Página 2')).toBeInTheDocument()

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Página anterior' })).not.toBeDisabled()
    )
    fireEvent.click(screen.getByRole('button', { name: 'Página anterior' }))
    await waitFor(() => expect(obtenerNoticias).toHaveBeenCalledWith(1))
  })

  it('muestra mensaje cuando no hay noticias', async () => {
    obtenerNoticias.mockResolvedValue({
      noticias: [],
      haySiguiente: false,
      hayAnterior: false,
    })
    renderHome()
    expect(
      await screen.findByText('No hay noticias todavía, espere a que se publiquen.')
    ).toBeInTheDocument()
  })

  it('muestra error y oculta paginación si falla la petición', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    obtenerNoticias.mockRejectedValue(new Error('red'))
    renderHome()
    expect(
      await screen.findByText('No se pudieron cargar las noticias, intenta de nuevo más tarde.')
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Página siguiente' })).toBeNull()
  })
})
