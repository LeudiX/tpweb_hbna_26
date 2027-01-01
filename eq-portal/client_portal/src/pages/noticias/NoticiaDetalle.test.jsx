import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../../services/noticiaService', () => ({
  obtenerNoticiaPorId: vi.fn(),
}))

import { obtenerNoticiaPorId } from '../../services/noticiaService'
import NoticiaDetalle from './NoticiaDetalle'

function renderDetalle(id = '1') {
  return render(
    <MemoryRouter initialEntries={[`/noticias/${id}`]}>
      <Routes>
        <Route path="/noticias/:id" element={<NoticiaDetalle />} />
      </Routes>
    </MemoryRouter>
  )
}

/**
 * Pruebas de caja blanca de NoticiaDetalle.
 * Se cubren carga, error, noticia sin datos, noticia con/sin autor y formato de fecha.
 */
describe('NoticiaDetalle', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('muestra cargando y luego el detalle con autor', async () => {
    obtenerNoticiaPorId.mockResolvedValue({
      id: 1,
      titulo: 'Título detalle',
      contenido: 'Cuerpo de la noticia',
      fecha: '2026-10-24',
      imagen: '/img.jpg',
      autor_detalle: { first_name: 'Ana', last_name: 'Pérez' },
    })
    renderDetalle()
    expect(screen.getByText('Cargando noticia...')).toBeInTheDocument()

    expect(await screen.findByText('Título detalle')).toBeInTheDocument()
    expect(obtenerNoticiaPorId).toHaveBeenCalledWith('1')
    expect(screen.getByText('Cuerpo de la noticia')).toBeInTheDocument()
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument()
    expect(screen.getByText(/octubre de 2026/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Volver al inicio/i })).toHaveAttribute(
      'href',
      '/'
    )
    expect(screen.getByAltText('Título detalle')).toHaveAttribute('src', '/img.jpg')
  })

  it('omite el autor cuando no viene autor_detalle', async () => {
    obtenerNoticiaPorId.mockResolvedValue({
      id: 2,
      titulo: 'Sin autor',
      contenido: 'Cuerpo',
      fecha: '2026-01-05',
      imagen: '/img2.jpg',
    })
    renderDetalle('2')
    expect(await screen.findByText('Sin autor')).toBeInTheDocument()
    expect(screen.queryByText(/Por:/)).toBeNull()
  })

  it('muestra error si falla la carga', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    // El servicio relanza el error tipado; el componente muestra su mensaje.
    obtenerNoticiaPorId.mockRejectedValue(new Error('404'))
    renderDetalle('99')
    expect(
      await screen.findByText('No se pudo cargar la noticia. Puede que haya sido eliminada.')
    ).toBeInTheDocument()
  })

  it('no renderiza artículo si el servicio devuelve null', async () => {
    obtenerNoticiaPorId.mockResolvedValue(null)
    const { container } = renderDetalle('5')
    await vi.waitFor(() => expect(screen.queryByText('Cargando noticia...')).toBeNull())
    expect(container.querySelector('.noticia-detalle')).toBeNull()
  })
})
