import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/noticiaService', () => ({
  obtenerNoticias: vi.fn(),
  crearNoticiaAdmin: vi.fn(),
  actualizarNoticiaAdmin: vi.fn(),
  eliminarNoticiaAdmin: vi.fn(),
  eliminarNoticiasMasivo: vi.fn(),
}))

vi.mock('../../components/tablas/tablasNoticias/NoticiaTable', () => ({
  default: ({ noticias, onEliminar, onEditar, setSelectedIds, cargando }) => (
    <div>
      <span>{cargando ? 'tabla-cargando' : `noticias-${noticias.length}`}</span>
      <button onClick={() => setSelectedIds([1, 2])}>Seleccionar dos</button>
      {noticias[0] && (
        <button onClick={() => onEditar(noticias[0])}>Editar primera</button>
      )}
      {noticias[0] && (
        <button onClick={() => onEliminar(noticias[0].id)}>Eliminar primera</button>
      )}
    </div>
  ),
}))

vi.mock('../../components/modals/NoticiaModal', () => ({
  default: ({ isOpen, onGuardar, onClose, itemEditando }) =>
    isOpen ? (
      <div data-testid="noticia-modal">
        <span>{itemEditando ? `editando-${itemEditando.id}` : 'creando'}</span>
        <button
          onClick={() =>
            onGuardar({ titulo: 'Noticia', confirmPassword: 'no-enviar' }, 'archivo-imagen')
          }
        >
          Guardar modal
        </button>
        <button onClick={onClose}>Cerrar modal</button>
      </div>
    ) : null,
}))

import {
  actualizarNoticiaAdmin,
  crearNoticiaAdmin,
  eliminarNoticiaAdmin,
  eliminarNoticiasMasivo,
  obtenerNoticias,
} from '../../services/noticiaService'
import NoticiasPage from './NoticiaPage'

const noticia = { id: 1, titulo: 'Noticia 1' }

/**
 * Pruebas de caja blanca de NoticiaPage.
 * Se cubren listado paginado, errores de carga, creación (limpiando
 * confirmPassword), edición, eliminación individual/masiva y confirmaciones.
 */
describe('NoticiasPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    obtenerNoticias.mockResolvedValue({
      noticias: [noticia],
      haySiguiente: true,
      hayAnterior: false,
    })
  })

  it('carga noticias y navega entre páginas', async () => {
    render(<NoticiasPage />)
    expect(screen.getByText('tabla-cargando')).toBeInTheDocument()
    expect(await screen.findByText('noticias-1')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()

    obtenerNoticias.mockResolvedValue({
      noticias: [noticia],
      haySiguiente: false,
      hayAnterior: true,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(obtenerNoticias).toHaveBeenCalledWith(2))
    expect(await screen.findByText('2')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Anterior' })).not.toBeDisabled()
    )
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    await waitFor(() => expect(obtenerNoticias).toHaveBeenCalledWith(1))
  })

  it('muestra error de carga', async () => {
    obtenerNoticias.mockRejectedValue(new Error('red'))
    render(<NoticiasPage />)
    expect(
      await screen.findByText('No se pudieron cargar las noticias.')
    ).toBeInTheDocument()
  })

  it('crea una noticia limpiando confirmPassword y envía la imagen', async () => {
    crearNoticiaAdmin.mockResolvedValue({ id: 2 })
    render(<NoticiasPage />)
    await screen.findByText('noticias-1')

    fireEvent.click(screen.getByRole('button', { name: '+ Publicar Noticia' }))
    expect(screen.getByText('creando')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))

    await waitFor(() =>
      expect(crearNoticiaAdmin).toHaveBeenCalledWith(
        { titulo: 'Noticia' },
        'archivo-imagen'
      )
    )
    expect(await screen.findByText('Noticia creada correctamente.')).toBeInTheDocument()
    expect(screen.queryByTestId('noticia-modal')).toBeNull()
  })

  it('edita una noticia correctamente', async () => {
    actualizarNoticiaAdmin.mockResolvedValue({ id: 1 })
    render(<NoticiasPage />)
    await screen.findByText('noticias-1')

    fireEvent.click(screen.getByRole('button', { name: 'Editar primera' }))
    expect(screen.getByText('editando-1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))

    await waitFor(() =>
      expect(actualizarNoticiaAdmin).toHaveBeenCalledWith(
        1,
        { titulo: 'Noticia' },
        'archivo-imagen'
      )
    )
    expect(await screen.findByText('Noticia actualizada correctamente.')).toBeInTheDocument()
  })

  it('muestra detalle de error del backend y mensaje genérico', async () => {
    crearNoticiaAdmin.mockRejectedValueOnce({
      response: { data: { titulo: ['Muy corto'], imagen: 'Inválida' } },
    })
    render(<NoticiasPage />)
    await screen.findByText('noticias-1')
    fireEvent.click(screen.getByRole('button', { name: '+ Publicar Noticia' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))
    expect(
      await screen.findByText('titulo: Muy corto | imagen: Inválida')
    ).toBeInTheDocument()

    crearNoticiaAdmin.mockRejectedValueOnce(new Error('sin data'))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))
    expect(
      await screen.findByText('Error al guardar la noticia.')
    ).toBeInTheDocument()
  })

  it('elimina una noticia y respeta confirmación/errores', async () => {
    eliminarNoticiaAdmin.mockResolvedValue({})
    render(<NoticiasPage />)
    await screen.findByText('noticias-1')

    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar primera' }))
    expect(eliminarNoticiaAdmin).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar primera' }))
    await waitFor(() => expect(eliminarNoticiaAdmin).toHaveBeenCalledWith(1))
    expect(
      await screen.findByText('Noticia eliminada correctamente.')
    ).toBeInTheDocument()

    eliminarNoticiaAdmin.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar primera' }))
    expect(
      await screen.findByText('No se pudo eliminar la noticia.')
    ).toBeInTheDocument()
  })

  it('elimina noticias en masa y maneja cancelación/error', async () => {
    eliminarNoticiasMasivo.mockResolvedValue({})
    render(<NoticiasPage />)
    await screen.findByText('noticias-1')

    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar dos' }))
    const boton = await screen.findByRole('button', {
      name: 'Eliminar Seleccionadas (2)',
    })

    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(boton)
    expect(eliminarNoticiasMasivo).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(boton)
    await waitFor(() => expect(eliminarNoticiasMasivo).toHaveBeenCalledWith([1, 2]))
    expect(
      await screen.findByText('2 noticias eliminadas correctamente.')
    ).toBeInTheDocument()

    eliminarNoticiasMasivo.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar dos' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Eliminar Seleccionadas (2)' })
    )
    expect(
      await screen.findByText('No se pudieron eliminar las noticias seleccionadas.')
    ).toBeInTheDocument()
  })

  it('cierra el modal con su botón Cancelar', async () => {
    render(<NoticiasPage />)
    await screen.findByText('noticias-1')
    fireEvent.click(screen.getByRole('button', { name: '+ Publicar Noticia' }))
    expect(screen.getByTestId('noticia-modal')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar modal' }))
    expect(screen.queryByTestId('noticia-modal')).toBeNull()
  })

  it('retrocede de página al eliminar masivamente todas las noticias de una página superior', async () => {
    render(<NoticiasPage />)
    await screen.findByText('noticias-1')
    obtenerNoticias.mockResolvedValue({
      noticias: [noticia],
      haySiguiente: false,
      hayAnterior: true,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(obtenerNoticias).toHaveBeenCalledWith(2))
    await screen.findByText('2')

    eliminarNoticiasMasivo.mockResolvedValue({})
    obtenerNoticias.mockClear()
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar dos' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Eliminar Seleccionadas (2)' })
    )
    await waitFor(() => expect(obtenerNoticias).toHaveBeenCalledWith(1))
  })

  it('retrocede de página al eliminar la única noticia de una página superior', async () => {
    render(<NoticiasPage />)
    await screen.findByText('noticias-1')
    obtenerNoticias.mockResolvedValue({
      noticias: [noticia],
      haySiguiente: false,
      hayAnterior: true,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(obtenerNoticias).toHaveBeenCalledWith(2))
    await screen.findByText('2')

    eliminarNoticiaAdmin.mockResolvedValue({})
    obtenerNoticias.mockClear()
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar primera' }))
    await waitFor(() => expect(obtenerNoticias).toHaveBeenCalledWith(1))
  })
})
