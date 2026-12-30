import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/institucionalService', () => ({
  obtenerCentros: vi.fn(),
  crearCentro: vi.fn(),
  actualizarCentro: vi.fn(),
  eliminarCentro: vi.fn(),
  eliminarCentrosMasivo: vi.fn(),
  obtenerConsejo: vi.fn(),
  crearConsejo: vi.fn(),
  actualizarConsejo: vi.fn(),
  eliminarConsejo: vi.fn(),
  eliminarConsejoMasivo: vi.fn(),
  obtenerDepartamentos: vi.fn(),
  crearDepartamento: vi.fn(),
  actualizarDepartamento: vi.fn(),
  eliminarDepartamento: vi.fn(),
  eliminarDepartamentosMasivo: vi.fn(),
  obtenerFeu: vi.fn(),
  crearFeu: vi.fn(),
  actualizarFeu: vi.fn(),
  eliminarFeu: vi.fn(),
  eliminarFEUMasivo: vi.fn(),
}))

vi.mock('../../components/tablas/centro/CentroTable', () => ({
  default: ({ datos, onEditar, onEliminar, setSelectedIds, cargando }) => (
    <div>
      <span>{cargando ? 'centro-cargando' : `centros-${datos.length}`}</span>
      <button onClick={() => setSelectedIds([1, 2])}>Seleccionar centros</button>
      {datos[0] && <button onClick={() => onEditar(datos[0])}>Editar centro</button>}
      {datos[0] && <button onClick={() => onEliminar(datos[0].id)}>Eliminar centro</button>}
    </div>
  ),
}))
vi.mock('../../components/tablas/consejo/ConsejoTable', () => ({
  default: ({ datos, onEditar, onEliminar, setSelectedIds, cargando }) => (
    <div>
      <span>{cargando ? 'consejo-cargando' : `consejo-${datos.length}`}</span>
      <button onClick={() => setSelectedIds([1, 2])}>Seleccionar consejo</button>
      {datos[0] && <button onClick={() => onEditar(datos[0])}>Editar consejo</button>}
      {datos[0] && <button onClick={() => onEliminar(datos[0].id)}>Eliminar consejo</button>}
    </div>
  ),
}))
vi.mock('../../components/tablas/departamento/DepartamentoTable', () => ({
  default: ({ datos, onEditar, onEliminar, setSelectedIds, cargando }) => (
    <div>
      <span>{cargando ? 'depto-cargando' : `deptos-${datos.length}`}</span>
      <button onClick={() => setSelectedIds([1, 2])}>Seleccionar deptos</button>
      {datos[0] && <button onClick={() => onEditar(datos[0])}>Editar depto</button>}
      {datos[0] && <button onClick={() => onEliminar(datos[0].id)}>Eliminar depto</button>}
    </div>
  ),
}))
vi.mock('../../components/tablas/feu/FeuTable', () => ({
  default: ({ datos, onEditar, onEliminar, setSelectedIds, cargando }) => (
    <div>
      <span>{cargando ? 'feu-cargando' : `feu-${datos.length}`}</span>
      <button onClick={() => setSelectedIds([1, 2])}>Seleccionar feu</button>
      {datos[0] && <button onClick={() => onEditar(datos[0])}>Editar feu</button>}
      {datos[0] && <button onClick={() => onEliminar(datos[0].id)}>Eliminar feu</button>}
    </div>
  ),
}))

vi.mock('../../components/formularios/CentroForm', () => ({
  default: ({ onGuardar }) => (
    <button onClick={() => onGuardar({ nombre: 'Centro Form' })}>Guardar Centro</button>
  ),
}))
vi.mock('../../components/formularios/ConsejoForm', () => ({
  default: ({ onGuardar }) => (
    <button onClick={() => onGuardar({ nombre: 'Miembro' }, 'foto-archivo')}>
      Guardar Consejo
    </button>
  ),
}))
vi.mock('../../components/formularios/DepartamentoForm', () => ({
  default: ({ onGuardar }) => (
    <button onClick={() => onGuardar({ nombre: 'Depto Form' })}>Guardar Departamento</button>
  ),
}))
vi.mock('../../components/formularios/FeuForm', () => ({
  default: ({ onGuardar }) => (
    <button onClick={() => onGuardar({ nombre: 'Feu Form' })}>Guardar FEU</button>
  ),
}))

import {
  actualizarCentro,
  actualizarConsejo,
  actualizarDepartamento,
  actualizarFeu,
  crearCentro,
  crearConsejo,
  crearDepartamento,
  crearFeu,
  eliminarCentro,
  eliminarCentrosMasivo,
  eliminarConsejo,
  eliminarConsejoMasivo,
  eliminarDepartamento,
  eliminarDepartamentosMasivo,
  eliminarFeu,
  eliminarFEUMasivo,
  obtenerCentros,
  obtenerConsejo,
  obtenerDepartamentos,
  obtenerFeu,
} from '../../services/institucionalService'
import CentroAdminPage from './CentroAdminPage'
import ConsejoAdminPage from './ConsejoAdminPage'
import DeptAdminPage from './DeptAdminPage'
import FeuAdminPage from './FeuAdminPage'

/**
 * Pruebas de caja blanca de las páginas de administración institucional.
 * Para cada entidad (Centros, Consejo, Departamentos, FEU) se cubren:
 * carga/paginación, error de carga, creación, edición, errores de guardado,
 * eliminación individual y masiva (con confirmación y errores).
 */
describe('CentroAdminPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    obtenerCentros.mockResolvedValue({
      centros: [{ id: 1, nombre: 'Centro' }],
      haySiguiente: true,
      hayAnterior: false,
    })
  })

  it('carga, pagina y muestra error de carga', async () => {
    render(<CentroAdminPage />)
    expect(screen.getByText('centro-cargando')).toBeInTheDocument()
    expect(await screen.findByText('centros-1')).toBeInTheDocument()

    obtenerCentros.mockResolvedValue({
      centros: [{ id: 1 }],
      haySiguiente: false,
      hayAnterior: true,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(obtenerCentros).toHaveBeenCalledWith(2))
    expect(await screen.findByText('Página 2')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Anterior' })).not.toBeDisabled()
    )
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    await waitFor(() => expect(obtenerCentros).toHaveBeenCalledWith(1))
  })

  it('muestra error de carga', async () => {
    obtenerCentros.mockRejectedValue(new Error('red'))
    render(<CentroAdminPage />)
    expect(
      await screen.findByText('No se pudieron cargar los centros.')
    ).toBeInTheDocument()
  })

  it('crea, edita y cancela el modal de centro', async () => {
    crearCentro.mockResolvedValue({ id: 2 })
    actualizarCentro.mockResolvedValue({ id: 1 })
    const { container } = render(<CentroAdminPage />)
    await screen.findByText('centros-1')

    // Crear
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Centro' }))
    expect(screen.getByRole('heading', { name: 'Nuevo Centro' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Centro' }))
    await waitFor(() => expect(crearCentro).toHaveBeenCalledWith({ nombre: 'Centro Form' }))
    expect(await screen.findByText('Centro creado correctamente.')).toBeInTheDocument()

    // Editar
    fireEvent.click(screen.getByRole('button', { name: 'Editar centro' }))
    expect(screen.getByRole('heading', { name: 'Editar Centro' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Centro' }))
    await waitFor(() =>
      expect(actualizarCentro).toHaveBeenCalledWith(1, { nombre: 'Centro Form' })
    )
    expect(await screen.findByText('Centro actualizado correctamente.')).toBeInTheDocument()

    // Abrir modal y cerrar con Cancelar / overlay / stopPropagation.
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Centro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('button', { name: 'Guardar Centro' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Centro' }))
    fireEvent.click(container.querySelector('.modal-contenido'))
    expect(screen.getByRole('button', { name: 'Guardar Centro' })).toBeInTheDocument()
    fireEvent.click(container.querySelector('.modal-overlay'))
    expect(screen.queryByRole('button', { name: 'Guardar Centro' })).toBeNull()
  })

  it('maneja errores de guardado (objeto, 401 y genérico)', async () => {
    crearCentro.mockRejectedValueOnce({
      response: { data: { nombre: ['Requerido'], jefe: 'Falta' } },
    })
    render(<CentroAdminPage />)
    await screen.findByText('centros-1')
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Centro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Centro' }))
    expect(await screen.findByText('nombre: Requerido | jefe: Falta')).toBeInTheDocument()

    crearCentro.mockRejectedValueOnce({ response: { status: 401 } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Centro' }))
    expect(
      await screen.findByText('Sesión expirada. Iniciá sesión nuevamente.')
    ).toBeInTheDocument()

    crearCentro.mockRejectedValueOnce(new Error('sin response'))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Centro' }))
    expect(
      await screen.findByText('Error al guardar centro de desarrollo.')
    ).toBeInTheDocument()
  })

  it('elimina individual y masivamente con cancelación y error', async () => {
    eliminarCentro.mockResolvedValue({})
    eliminarCentrosMasivo.mockResolvedValue({})
    render(<CentroAdminPage />)
    await screen.findByText('centros-1')

    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar centro' }))
    expect(eliminarCentro).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar centro' }))
    await waitFor(() => expect(eliminarCentro).toHaveBeenCalledWith(1))
    expect(await screen.findByText('Centro eliminado correctamente.')).toBeInTheDocument()

    eliminarCentro.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar centro' }))
    expect(await screen.findByText('No se pudo eliminar el centro.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar centros' }))
    const masivo = await screen.findByRole('button', { name: 'Eliminar Seleccionados (2)' })
    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(masivo)
    expect(eliminarCentrosMasivo).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(masivo)
    await waitFor(() => expect(eliminarCentrosMasivo).toHaveBeenCalledWith([1, 2]))
    expect(
      await screen.findByText('2 centros eliminados correctamente.')
    ).toBeInTheDocument()

    eliminarCentrosMasivo.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar centros' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Eliminar Seleccionados (2)' })
    )
    expect(
      await screen.findByText('No se pudieron eliminar los centros seleccionados.')
    ).toBeInTheDocument()
  })
})

describe('ConsejoAdminPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    obtenerConsejo.mockResolvedValue({
      consejo: [{ id: 1, nombre: 'Ana' }],
      haySiguiente: true,
      hayAnterior: false,
    })
  })

  it('carga, pagina y maneja error de carga', async () => {
    render(<ConsejoAdminPage />)
    expect(screen.getByText('consejo-cargando')).toBeInTheDocument()
    expect(await screen.findByText('consejo-1')).toBeInTheDocument()

    obtenerConsejo.mockResolvedValue({
      consejo: [{ id: 1 }],
      haySiguiente: true,
      hayAnterior: true,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(obtenerConsejo).toHaveBeenCalledWith(2))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Anterior' })).not.toBeDisabled()
    )
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    await waitFor(() => expect(obtenerConsejo).toHaveBeenCalledWith(1))
  })

  it('muestra error de carga', async () => {
    obtenerConsejo.mockRejectedValue(new Error('red'))
    render(<ConsejoAdminPage />)
    expect(
      await screen.findByText('No se pudieron cargar los miembros del consejo.')
    ).toBeInTheDocument()
  })

  it('crea, edita y maneja errores de guardado con foto', async () => {
    crearConsejo.mockResolvedValue({ id: 2 })
    actualizarConsejo.mockResolvedValue({ id: 1 })
    render(<ConsejoAdminPage />)
    await screen.findByText('consejo-1')

    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo miembro' }))
    expect(screen.getByRole('heading', { name: 'Nuevo Miembro' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Consejo' }))
    await waitFor(() =>
      expect(crearConsejo).toHaveBeenCalledWith({ nombre: 'Miembro' }, 'foto-archivo')
    )
    expect(
      await screen.findByText('Miembro del consejo creado correctamente.')
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Editar consejo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Consejo' }))
    await waitFor(() =>
      expect(actualizarConsejo).toHaveBeenCalledWith(
        1,
        { nombre: 'Miembro' },
        'foto-archivo'
      )
    )
    expect(
      await screen.findByText('Miembro del consejo actualizado correctamente.')
    ).toBeInTheDocument()

    // Errores de guardado.
    crearConsejo.mockRejectedValueOnce({
      response: { data: { nombre: ['Requerido'], cargo: 'Falta' } },
    })
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo miembro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Consejo' }))
    expect(await screen.findByText('nombre: Requerido | cargo: Falta')).toBeInTheDocument()

    crearConsejo.mockRejectedValueOnce(new Error('boom'))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Consejo' }))
    expect(
      await screen.findByText('Error al guardar miembro del consejo.')
    ).toBeInTheDocument()

    // Cierre del modal por botón y por overlay.
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('button', { name: 'Guardar Consejo' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo miembro' }))
    fireEvent.click(document.querySelector('.modal-overlay'))
    expect(screen.queryByRole('button', { name: 'Guardar Consejo' })).toBeNull()
  })

  it('elimina individual y masivamente con confirmación y errores', async () => {
    eliminarConsejo.mockResolvedValue({})
    eliminarConsejoMasivo.mockResolvedValue({})
    render(<ConsejoAdminPage />)
    await screen.findByText('consejo-1')

    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar consejo' }))
    expect(eliminarConsejo).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar consejo' }))
    await waitFor(() => expect(eliminarConsejo).toHaveBeenCalledWith(1))
    expect(
      await screen.findByText('Miembro del consejo eliminado correctamente.')
    ).toBeInTheDocument()

    eliminarConsejo.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar consejo' }))
    expect(
      await screen.findByText('No se pudo eliminar el miembro del consejo.')
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar consejo' }))
    const masivo = await screen.findByRole('button', { name: 'Eliminar Seleccionados (2)' })
    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(masivo)
    expect(eliminarConsejoMasivo).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(masivo)
    await waitFor(() => expect(eliminarConsejoMasivo).toHaveBeenCalledWith([1, 2]))
    expect(
      await screen.findByText('2 miembros del consejo eliminados correctamente.')
    ).toBeInTheDocument()

    eliminarConsejoMasivo.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar consejo' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Eliminar Seleccionados (2)' })
    )
    expect(
      await screen.findByText(
        'No se pudieron eliminar los miembros del consejo seleccionados.'
      )
    ).toBeInTheDocument()
  })
})

describe('DeptAdminPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    obtenerDepartamentos.mockResolvedValue({
      departamentos: [{ id: 1, nombre: 'Dpto' }],
      haySiguiente: true,
      hayAnterior: false,
    })
  })

  it('carga, pagina y maneja error de carga', async () => {
    render(<DeptAdminPage />)
    expect(screen.getByText('depto-cargando')).toBeInTheDocument()
    expect(await screen.findByText('deptos-1')).toBeInTheDocument()

    obtenerDepartamentos.mockResolvedValue({
      departamentos: [{ id: 1 }],
      haySiguiente: true,
      hayAnterior: true,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(obtenerDepartamentos).toHaveBeenCalledWith(2))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Anterior' })).not.toBeDisabled()
    )
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    await waitFor(() => expect(obtenerDepartamentos).toHaveBeenCalledWith(1))
  })

  it('muestra error de carga', async () => {
    obtenerDepartamentos.mockRejectedValue(new Error('red'))
    render(<DeptAdminPage />)
    expect(
      await screen.findByText('No se pudieron cargar los departamentos.')
    ).toBeInTheDocument()
  })

  it('crea, edita y maneja errores de guardado', async () => {
    crearDepartamento.mockResolvedValue({ id: 2 })
    actualizarDepartamento.mockResolvedValue({ id: 1 })
    render(<DeptAdminPage />)
    await screen.findByText('deptos-1')

    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Departamento' }))
    expect(screen.getByRole('heading', { name: 'Nuevo Departamento' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Departamento' }))
    await waitFor(() =>
      expect(crearDepartamento).toHaveBeenCalledWith({ nombre: 'Depto Form' })
    )
    expect(
      await screen.findByText('Departamento creado correctamente.')
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Editar depto' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Departamento' }))
    await waitFor(() =>
      expect(actualizarDepartamento).toHaveBeenCalledWith(1, { nombre: 'Depto Form' })
    )
    expect(
      await screen.findByText('Departamento actualizado correctamente.')
    ).toBeInTheDocument()

    crearDepartamento.mockRejectedValueOnce({
      response: { data: { nombre: ['Requerido'] } },
    })
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Departamento' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Departamento' }))
    expect(await screen.findByText('nombre: Requerido')).toBeInTheDocument()

    crearDepartamento.mockRejectedValueOnce(new Error('boom'))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Departamento' }))
    expect(
      await screen.findByText('Error al guardar departamento.')
    ).toBeInTheDocument()

    // Cierre del modal por botón y por overlay.
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('button', { name: 'Guardar Departamento' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Departamento' }))
    fireEvent.click(document.querySelector('.modal-overlay'))
    expect(screen.queryByRole('button', { name: 'Guardar Departamento' })).toBeNull()
  })

  it('elimina individual y masivamente con confirmación y errores', async () => {
    eliminarDepartamento.mockResolvedValue({})
    eliminarDepartamentosMasivo.mockResolvedValue({})
    render(<DeptAdminPage />)
    await screen.findByText('deptos-1')

    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar depto' }))
    expect(eliminarDepartamento).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar depto' }))
    await waitFor(() => expect(eliminarDepartamento).toHaveBeenCalledWith(1))
    expect(
      await screen.findByText('Departamento eliminado correctamente.')
    ).toBeInTheDocument()

    eliminarDepartamento.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar depto' }))
    expect(
      await screen.findByText('No se pudo eliminar el departamento.')
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar deptos' }))
    const masivo = await screen.findByRole('button', { name: 'Eliminar Seleccionados (2)' })
    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(masivo)
    expect(eliminarDepartamentosMasivo).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(masivo)
    await waitFor(() => expect(eliminarDepartamentosMasivo).toHaveBeenCalledWith([1, 2]))
    expect(
      await screen.findByText('2 departamentos eliminados correctamente.')
    ).toBeInTheDocument()

    eliminarDepartamentosMasivo.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar deptos' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Eliminar Seleccionados (2)' })
    )
    expect(
      await screen.findByText(
        'No se pudieron eliminar los departamentos seleccionados.'
      )
    ).toBeInTheDocument()
  })
})

describe('FeuAdminPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    obtenerFeu.mockResolvedValue({
      feu: [{ id: 1, nombre: 'Luis' }],
      haySiguiente: true,
      hayAnterior: false,
    })
  })

  it('carga, pagina y maneja error de carga', async () => {
    render(<FeuAdminPage />)
    expect(screen.getByText('feu-cargando')).toBeInTheDocument()
    expect(await screen.findByText('feu-1')).toBeInTheDocument()

    obtenerFeu.mockResolvedValue({
      feu: [{ id: 1 }],
      haySiguiente: true,
      hayAnterior: true,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(obtenerFeu).toHaveBeenCalledWith(2))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Anterior' })).not.toBeDisabled()
    )
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    await waitFor(() => expect(obtenerFeu).toHaveBeenCalledWith(1))
  })

  it('muestra error de carga', async () => {
    obtenerFeu.mockRejectedValue(new Error('red'))
    render(<FeuAdminPage />)
    expect(
      await screen.findByText('No se pudieron cargar los miembros FEU.')
    ).toBeInTheDocument()
  })

  it('crea, edita y maneja errores de guardado', async () => {
    crearFeu.mockResolvedValue({ id: 2 })
    actualizarFeu.mockResolvedValue({ id: 1 })
    render(<FeuAdminPage />)
    await screen.findByText('feu-1')

    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Secretario de la FEU' }))
    expect(screen.getByRole('heading', { name: 'Nuevo Secretario' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar FEU' }))
    await waitFor(() => expect(crearFeu).toHaveBeenCalledWith({ nombre: 'Feu Form' }))
    expect(
      await screen.findByText('Miembro FEU creado correctamente.')
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Editar feu' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar FEU' }))
    await waitFor(() =>
      expect(actualizarFeu).toHaveBeenCalledWith(1, { nombre: 'Feu Form' })
    )
    expect(
      await screen.findByText('Miembro FEU actualizado correctamente.')
    ).toBeInTheDocument()

    crearFeu.mockRejectedValueOnce({ response: { data: { nombre: ['Requerido'] } } })
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Secretario de la FEU' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar FEU' }))
    expect(await screen.findByText('nombre: Requerido')).toBeInTheDocument()

    crearFeu.mockRejectedValueOnce(new Error('boom'))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar FEU' }))
    expect(
      await screen.findByText('Error al guardar miembro FEU.')
    ).toBeInTheDocument()

    // Cierre del modal por botón y por overlay.
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('button', { name: 'Guardar FEU' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Secretario de la FEU' }))
    fireEvent.click(document.querySelector('.modal-overlay'))
    expect(screen.queryByRole('button', { name: 'Guardar FEU' })).toBeNull()
  })

  it('elimina individual y masivamente con confirmación y errores', async () => {
    eliminarFeu.mockResolvedValue({})
    eliminarFEUMasivo.mockResolvedValue({})
    render(<FeuAdminPage />)
    await screen.findByText('feu-1')

    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar feu' }))
    expect(eliminarFeu).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar feu' }))
    await waitFor(() => expect(eliminarFeu).toHaveBeenCalledWith(1))
    expect(
      await screen.findByText('Miembro FEU eliminado correctamente.')
    ).toBeInTheDocument()

    eliminarFeu.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar feu' }))
    expect(
      await screen.findByText('No se pudo eliminar el miembro FEU.')
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar feu' }))
    const masivo = await screen.findByRole('button', { name: 'Eliminar Seleccionados (2)' })
    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(masivo)
    expect(eliminarFEUMasivo).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(masivo)
    await waitFor(() => expect(eliminarFEUMasivo).toHaveBeenCalledWith([1, 2]))
    expect(
      await screen.findByText('2 miembros FEU eliminados correctamente.')
    ).toBeInTheDocument()

    eliminarFEUMasivo.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar feu' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Eliminar Seleccionados (2)' })
    )
    expect(
      await screen.findByText('No se pudieron eliminar los miembros FEU seleccionados.')
    ).toBeInTheDocument()
  })
})
