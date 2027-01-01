import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/eventoService', () => ({
  obtenerEventos: vi.fn(),
  crearEventoAdmin: vi.fn(),
  actualizarEventoAdmin: vi.fn(),
  eliminarEventoAdmin: vi.fn(),
  eliminarEventosMasivo: vi.fn(),
}))

// Se simulan los componentes hijos para disparar directamente los callbacks
// de la página (selección, edición, eliminación y guardado del modal).
vi.mock('../../components/tablas/tablaEventos/EventoTable', () => ({
  default: ({ eventos, onEditar, onEliminar, setSelectedIds, cargando }) => (
    <div>
      <span>{cargando ? 'tabla-cargando' : `eventos-${eventos.length}`}</span>
      <button onClick={() => setSelectedIds([1, 2])}>Seleccionar dos</button>
      {eventos[0] && (
        <button onClick={() => onEditar(eventos[0])}>Editar primero</button>
      )}
      {eventos[0] && (
        <button onClick={() => onEliminar(eventos[0].id)}>Eliminar primero</button>
      )}
    </div>
  ),
}))

vi.mock('../../components/modals/EventoModal', () => ({
  default: ({ isOpen, onGuardar, onClose, itemEditando }) =>
    isOpen ? (
      <div data-testid="evento-modal">
        <span>{itemEditando ? `editando-${itemEditando.id}` : 'creando'}</span>
        <button onClick={() => onGuardar({ titulo: 'Formulario' })}>Guardar modal</button>
        <button onClick={onClose}>Cerrar modal</button>
      </div>
    ) : null,
}))

import {
  actualizarEventoAdmin,
  crearEventoAdmin,
  eliminarEventoAdmin,
  eliminarEventosMasivo,
  obtenerEventos,
} from '../../services/eventoService'
import EventosPage from './EventoPage'

const evento = { id: 1, titulo: 'Evento 1' }

/**
 * Pruebas de caja blanca de EventoPage.
 * Se cubren carga paginada, error de carga, creación, edición, eliminación
 * individual/masiva, confirmaciones canceladas y mensajes de error.
 */
describe('EventosPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    obtenerEventos.mockResolvedValue({
      eventos: [evento],
      haySiguiente: true,
      hayAnterior: false,
    })
  })

  it('carga eventos y permite navegar entre páginas', async () => {
    render(<EventosPage />)
    expect(screen.getByText('tabla-cargando')).toBeInTheDocument()
    expect(await screen.findByText('eventos-1')).toBeInTheDocument()
    expect(obtenerEventos).toHaveBeenCalledWith(1)

    const anterior = screen.getByRole('button', { name: 'Anterior' })
    const siguiente = screen.getByRole('button', { name: 'Siguiente' })
    expect(anterior).toBeDisabled()
    expect(siguiente).not.toBeDisabled()

    obtenerEventos.mockResolvedValue({
      eventos: [evento],
      haySiguiente: false,
      hayAnterior: true,
    })
    fireEvent.click(siguiente)
    expect(await screen.findByText('Página 2')).toBeInTheDocument()
    await waitFor(() => expect(obtenerEventos).toHaveBeenCalledWith(2))

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Anterior' })).not.toBeDisabled()
    )
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    await waitFor(() => expect(obtenerEventos).toHaveBeenCalledWith(1))
  })

  it('muestra error si no se pueden cargar los eventos', async () => {
    obtenerEventos.mockRejectedValue(new Error('red'))
    render(<EventosPage />)
    expect(
      await screen.findByText('No se pudieron cargar los eventos.')
    ).toBeInTheDocument()
    expect(await screen.findByText('eventos-0')).toBeInTheDocument()
  })

  it('crea un evento correctamente y cierra el modal', async () => {
    crearEventoAdmin.mockResolvedValue({ id: 2 })
    render(<EventosPage />)
    await screen.findByText('eventos-1')

    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Evento' }))
    expect(screen.getByText('creando')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))

    await waitFor(() =>
      expect(crearEventoAdmin).toHaveBeenCalledWith({ titulo: 'Formulario' })
    )
    expect(await screen.findByText('Evento creado correctamente.')).toBeInTheDocument()
    expect(screen.queryByTestId('evento-modal')).toBeNull()
  })

  it('edita un evento correctamente', async () => {
    actualizarEventoAdmin.mockResolvedValue({ id: 1 })
    render(<EventosPage />)
    await screen.findByText('eventos-1')

    fireEvent.click(screen.getByRole('button', { name: 'Editar primero' }))
    expect(screen.getByText('editando-1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))

    await waitFor(() =>
      expect(actualizarEventoAdmin).toHaveBeenCalledWith(1, { titulo: 'Formulario' })
    )
    expect(await screen.findByText('Evento actualizado correctamente.')).toBeInTheDocument()
  })

  it('muestra errores de guardado con y sin detalle del backend', async () => {
    crearEventoAdmin.mockRejectedValueOnce({
      response: { data: { titulo: ['Requerido'], otro: 'Falló' } },
    })
    render(<EventosPage />)
    await screen.findByText('eventos-1')

    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Evento' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))
    expect(
      await screen.findByText('titulo: Requerido | otro: Falló')
    ).toBeInTheDocument()

    // Sin response.data: mensaje genérico.
    crearEventoAdmin.mockRejectedValueOnce(new Error('sin detalle'))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))
    expect(await screen.findByText('Error al guardar el evento.')).toBeInTheDocument()
  })

  it('elimina un evento respetando la confirmación', async () => {
    eliminarEventoAdmin.mockResolvedValue({})
    render(<EventosPage />)
    await screen.findByText('eventos-1')

    // Confirmación cancelada: no elimina.
    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar primero' }))
    expect(eliminarEventoAdmin).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar primero' }))
    await waitFor(() => expect(eliminarEventoAdmin).toHaveBeenCalledWith(1))
    expect(await screen.findByText('Evento eliminado correctamente.')).toBeInTheDocument()
  })

  it('muestra error al fallar la eliminación individual', async () => {
    eliminarEventoAdmin.mockRejectedValue(new Error('fallo'))
    render(<EventosPage />)
    await screen.findByText('eventos-1')
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar primero' }))
    expect(await screen.findByText('No se pudo eliminar el evento.')).toBeInTheDocument()
  })

  it('elimina seleccionados de forma masiva y maneja cancelación/error', async () => {
    eliminarEventosMasivo.mockResolvedValue({})
    render(<EventosPage />)
    await screen.findByText('eventos-1')

    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar dos' }))
    const botonMasivo = await screen.findByRole('button', {
      name: 'Eliminar Seleccionados (2)',
    })

    // Cancelar confirmación.
    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(botonMasivo)
    expect(eliminarEventosMasivo).not.toHaveBeenCalled()

    // Confirmar.
    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(botonMasivo)
    await waitFor(() => expect(eliminarEventosMasivo).toHaveBeenCalledWith([1, 2]))
    expect(
      await screen.findByText('2 eventos eliminados correctamente.')
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /Eliminar Seleccionados/ })
      ).toBeNull()
    )

    // Error masivo.
    eliminarEventosMasivo.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar dos' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Eliminar Seleccionados (2)' })
    )
    expect(
      await screen.findByText('No se pudieron eliminar los eventos seleccionados.')
    ).toBeInTheDocument()
  })

  it('cierra el modal con su botón Cancelar', async () => {
    render(<EventosPage />)
    await screen.findByText('eventos-1')
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Evento' }))
    expect(screen.getByTestId('evento-modal')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar modal' }))
    expect(screen.queryByTestId('evento-modal')).toBeNull()
  })

  it('retrocede de página al eliminar masivamente todos los eventos de una página superior', async () => {
    render(<EventosPage />)
    await screen.findByText('eventos-1')
    obtenerEventos.mockResolvedValue({
      eventos: [evento],
      haySiguiente: false,
      hayAnterior: true,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(obtenerEventos).toHaveBeenCalledWith(2))
    await screen.findByText('Página 2')

    eliminarEventosMasivo.mockResolvedValue({})
    obtenerEventos.mockClear()
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar dos' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Eliminar Seleccionados (2)' })
    )
    await waitFor(() => expect(obtenerEventos).toHaveBeenCalledWith(1))
  })

  it('retrocede de página cuando la última eliminación deja vacía la página', async () => {
    // Cubre la rama quedanEnPagina <= 0 && page > 1.
    render(<EventosPage />)
    await screen.findByText('eventos-1')

    // Ir a página 2 con un solo evento.
    obtenerEventos.mockResolvedValue({
      eventos: [evento],
      haySiguiente: false,
      hayAnterior: true,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await screen.findByText('Página 2')

    eliminarEventoAdmin.mockResolvedValue({})
    obtenerEventos.mockClear()
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar primero' }))

    await waitFor(() => expect(obtenerEventos).toHaveBeenCalledWith(1))
    expect(await screen.findByText('Página 1')).toBeInTheDocument()
  })
})
