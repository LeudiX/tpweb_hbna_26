import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const modalState = vi.hoisted(() => ({
  password: 'Secreta1!',
  rol: 'editor',
}))

vi.mock('../../services/usuarioService', () => ({
  obtenerUsuarios: vi.fn(),
  crearUsuario: vi.fn(),
  actualizarUsuario: vi.fn(),
  eliminarUsuario: vi.fn(),
  eliminarUsuariosMasivo: vi.fn(),
}))

vi.mock('../../components/tablas/tablaUsuarios/tablaUsuario', () => ({
  default: ({ usuarios, onEliminar, onEditar, setSelectedIds, cargando }) => (
    <div>
      <span>{cargando ? 'tabla-cargando' : `usuarios-${usuarios.length}`}</span>
      <button onClick={() => setSelectedIds([1, 2])}>Seleccionar dos</button>
      {usuarios[0] && (
        <button onClick={() => onEditar(usuarios[0])}>Editar primero</button>
      )}
      {usuarios[0] && (
        <button onClick={() => onEliminar(usuarios[0].id)}>Eliminar primero</button>
      )}
    </div>
  ),
}))

vi.mock('../../components/modals/UsuarioModal', () => ({
  default: ({
    isOpen,
    onGuardar,
    onClose,
    itemEditando,
    rolInicial,
    erroresBackend,
    onValidacion,
  }) =>
    isOpen ? (
      <div data-testid="usuario-modal">
        <span>{itemEditando ? `editando-${itemEditando.id}` : 'creando'}</span>
        <span data-testid="rol-inicial">{rolInicial}</span>
        <span data-testid="errores-backend">{JSON.stringify(erroresBackend)}</span>
        <button
          onClick={() =>
            onGuardar({
              username: 'usuario_nuevo',
              email: 'nuevo@fti.cu',
              ci: '01010100001',
              password: modalState.password,
              confirmPassword: 'no-enviar',
              rol: modalState.rol,
            })
          }
        >
          Guardar modal
        </button>
        <button onClick={() => onValidacion('Datos Incorrectos')}>Invalidar</button>
        <button onClick={onClose}>Cerrar modal</button>
      </div>
    ) : null,
}))

import {
  actualizarUsuario,
  crearUsuario,
  eliminarUsuario,
  eliminarUsuariosMasivo,
  obtenerUsuarios,
} from '../../services/usuarioService'
import UsuariosPage from './UsuarioPage'

const usuario = {
  id: 1,
  username: 'ana',
  email: 'ana@fti.cu',
  ci: '01010100001',
  rol: 'admin',
}

/**
 * Pruebas de caja blanca de UsuarioPage.
 * Se cubren filtros por rol, paginación, carga con 403, guardado (crear/editar,
 * contraseña opcional, cambio de filtro, errores 400/401/otros), eliminación
 * individual y masiva.
 */
describe('UsuariosPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    modalState.password = 'Secreta1!'
    modalState.rol = 'editor'
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    obtenerUsuarios.mockResolvedValue({
      usuarios: [usuario],
      haySiguiente: true,
      hayAnterior: false,
    })
  })

  it('carga usuarios, pagina y cambia de filtro', async () => {
    render(<UsuariosPage />)
    expect(screen.getByText('tabla-cargando')).toBeInTheDocument()
    expect(await screen.findByText('usuarios-1')).toBeInTheDocument()
    expect(obtenerUsuarios).toHaveBeenCalledWith(1, 'all')

    // Filtro Admin: reinicia página y consulta con rol.
    fireEvent.click(screen.getByRole('button', { name: 'Administradores' }))
    await waitFor(() => expect(obtenerUsuarios).toHaveBeenCalledWith(1, 'admin'))

    // Filtro Editor.
    fireEvent.click(screen.getByRole('button', { name: 'Editores' }))
    await waitFor(() => expect(obtenerUsuarios).toHaveBeenCalledWith(1, 'editor'))

    // Filtro Todos.
    fireEvent.click(screen.getByRole('button', { name: 'Todos' }))
    await waitFor(() => expect(obtenerUsuarios).toHaveBeenCalledWith(1, 'all'))

    // Paginación.
    obtenerUsuarios.mockResolvedValue({
      usuarios: [usuario],
      haySiguiente: false,
      hayAnterior: true,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(obtenerUsuarios).toHaveBeenCalledWith(2, 'all'))
    expect(await screen.findByText('Página 2')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Anterior' })).not.toBeDisabled()
    )
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    await waitFor(() => expect(obtenerUsuarios).toHaveBeenCalledWith(1, 'all'))
  })

  it('maneja error 403 y otros errores al cargar', async () => {
    obtenerUsuarios.mockRejectedValueOnce({ response: { status: 403 } })
    const { unmount } = render(<UsuariosPage />)
    expect(
      await screen.findByText('No tienes permisos para ver los usuarios.')
    ).toBeInTheDocument()
    unmount()

    // Error distinto de 403: no muestra toast, pero termina la carga.
    obtenerUsuarios.mockRejectedValueOnce(new Error('500'))
    render(<UsuariosPage />)
    expect(await screen.findByText('usuarios-0')).toBeInTheDocument()
  })

  it('crea un editor desde filtro todos: limpia confirmPassword y envía rol', async () => {
    crearUsuario.mockResolvedValue({ id: 2 })
    render(<UsuariosPage />)
    await screen.findByText('usuarios-1')

    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Usuario' }))
    expect(screen.getByTestId('rol-inicial')).toHaveTextContent('editor')
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))

    await waitFor(() =>
      expect(crearUsuario).toHaveBeenCalledWith({
        username: 'usuario_nuevo',
        email: 'nuevo@fti.cu',
        ci: '01010100001',
        password: 'Secreta1!',
        rol: 'editor',
      })
    )
    expect(
      await screen.findByText('Guardado Satisfactoriamente')
    ).toBeInTheDocument()
    // Como el rol creado difiere del filtro "all", se cambia el filtro a editor.
    await waitFor(() => expect(obtenerUsuarios).toHaveBeenCalledWith(1, 'editor'))
  })

  it('crea sin contraseña cuando está vacía y evita recargar si rol ya coincide con filtro', async () => {
    // Filtro admin y rol admin: no entra en la rama de cambio de filtro.
    crearUsuario.mockResolvedValue({ id: 3 })
    modalState.password = '   '
    modalState.rol = 'admin'
    render(<UsuariosPage />)
    await screen.findByText('usuarios-1')

    fireEvent.click(screen.getByRole('button', { name: 'Administradores' }))
    await waitFor(() => expect(obtenerUsuarios).toHaveBeenCalledWith(1, 'admin'))
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Usuario' }))
    expect(screen.getByTestId('rol-inicial')).toHaveTextContent('admin')
    obtenerUsuarios.mockClear()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))

    await waitFor(() => expect(crearUsuario).toHaveBeenCalled())
    const payload = crearUsuario.mock.calls[0][0]
    expect(payload).not.toHaveProperty('password')
    expect(payload).not.toHaveProperty('confirmPassword')
    expect(payload.rol).toBe('admin')
    await waitFor(() =>
      expect(obtenerUsuarios).toHaveBeenCalledWith(1, 'admin')
    )
  })

  it('edita un usuario y envía solo los campos esperados', async () => {
    actualizarUsuario.mockResolvedValue({ id: 1 })
    modalState.password = ''
    modalState.rol = 'editor'
    render(<UsuariosPage />)
    await screen.findByText('usuarios-1')

    fireEvent.click(screen.getByRole('button', { name: 'Editar primero' }))
    expect(screen.getByText('editando-1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))

    await waitFor(() =>
      expect(actualizarUsuario).toHaveBeenCalledWith(1, {
        username: 'usuario_nuevo',
        email: 'nuevo@fti.cu',
        ci: '01010100001',
        rol: 'editor',
      })
    )
    expect(
      await screen.findByText('Modificado Satisfactoriamente')
    ).toBeInTheDocument()
  })

  it('muestra errores 400 por campo y el toast Datos Incorrectos', async () => {
    crearUsuario.mockRejectedValue({
      response: {
        status: 400,
        data: { ci: ['Ya existe'], email: 'Inválido', general: [] },
      },
    })
    render(<UsuariosPage />)
    await screen.findByText('usuarios-1')
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Usuario' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))

    expect(await screen.findByText('Datos Incorrectos')).toBeInTheDocument()
    expect(screen.getByTestId('errores-backend')).toHaveTextContent(
      JSON.stringify({ ci: 'Ya existe', email: 'Inválido' })
    )
  })

  it('muestra error genérico o de permisos según el status', async () => {
    crearUsuario.mockRejectedValueOnce({ response: { status: 401 } })
    render(<UsuariosPage />)
    await screen.findByText('usuarios-1')
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Usuario' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))
    expect(
      await screen.findByText('No tienes permisos para realizar esta acción.')
    ).toBeInTheDocument()

    // Error genérico sin response.
    crearUsuario.mockRejectedValueOnce(new Error('boom'))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar modal' }))
    expect(
      await screen.findByText('Error al guardar el usuario.')
    ).toBeInTheDocument()
  })

  it('cierra el modal de usuario con el botón Cerrar', async () => {
    render(<UsuariosPage />)
    await screen.findByText('usuarios-1')
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Usuario' }))
    expect(screen.getByTestId('usuario-modal')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar modal' }))
    expect(screen.queryByTestId('usuario-modal')).toBeNull()
  })

  it('propaga el mensaje de validación del formulario al toast de error', async () => {
    render(<UsuariosPage />)
    await screen.findByText('usuarios-1')
    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Usuario' }))
    fireEvent.click(screen.getByRole('button', { name: 'Invalidar' }))
    expect(await screen.findByText('Datos Incorrectos')).toBeInTheDocument()
  })

  it('elimina un usuario y respeta la confirmación', async () => {
    eliminarUsuario.mockResolvedValue({})
    render(<UsuariosPage />)
    await screen.findByText('usuarios-1')

    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar primero' }))
    expect(eliminarUsuario).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar primero' }))
    await waitFor(() => expect(eliminarUsuario).toHaveBeenCalledWith(1))
    expect(
      await screen.findByText('Usuario eliminado correctamente.')
    ).toBeInTheDocument()

    eliminarUsuario.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar primero' }))
    expect(
      await screen.findByText('No se pudo eliminar el usuario.')
    ).toBeInTheDocument()
  })

  it('elimina usuarios en masa con confirmación y manejo de error', async () => {
    eliminarUsuariosMasivo.mockResolvedValue({})
    render(<UsuariosPage />)
    await screen.findByText('usuarios-1')
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar dos' }))
    const boton = await screen.findByRole('button', {
      name: 'Eliminar Seleccionados (2)',
    })

    window.confirm.mockReturnValueOnce(false)
    fireEvent.click(boton)
    expect(eliminarUsuariosMasivo).not.toHaveBeenCalled()

    window.confirm.mockReturnValueOnce(true)
    fireEvent.click(boton)
    await waitFor(() => expect(eliminarUsuariosMasivo).toHaveBeenCalledWith([1, 2]))
    expect(
      await screen.findByText('2 usuarios eliminados correctamente.')
    ).toBeInTheDocument()

    eliminarUsuariosMasivo.mockRejectedValue(new Error('fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar dos' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Eliminar Seleccionados (2)' })
    )
    expect(
      await screen.findByText('No se pudieron eliminar los usuarios seleccionados.')
    ).toBeInTheDocument()
  })
})
