import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import UsuarioForm from './UsuarioForm'

/**
 * Pruebas del formulario de usuarios con Vitest + React Testing Library.
 *
 * Se combinan dos enfoques:
 * - Caja negra por partición de equivalencias (clases válidas/inválidas).
 * - Caja blanca por camino básico: cada prueba comenta qué rama del
 *   componente (onValid, onInvalid, useEffect de errores, PasswordInput)
 *   se está ejecutando.
 */

describe('UsuarioForm - Caja negra: Partición de equivalencias', () => {
  /* Casos de prueba */
  it('CP-FE-01: registra correctamente con datos válidos (clase válida)', async () => {
    const onSubmit = vi.fn()

    /* Renderizar el Componente UsuarioForm en el DOM virtual*/
    render(
      <UsuarioForm
        rolInicial="editor"
        onGuardar={onSubmit}
        onValidacion={vi.fn()}
        itemEditando={null}
      />
    )

    const user = userEvent.setup()

    /* Simulación de un usuario escribiendo los datos en el input del formulario, 
    comprobando que en la pantalla esté el label con el texto (usando expresiones regulares sin importar May o Min) 
    y si lo encuentra rellena el campo */
    await user.type(screen.getByLabelText(/Nombre de Usuario/i), 'editor_prueba')
    await user.type(screen.getByLabelText(/Correo Electrónico/i), 'editor@fti.cu')
    await user.type(screen.getByLabelText(/Carnet de Identidad/i), '01010100001')
    await user.selectOptions(screen.getByLabelText(/Rol/i), 'Editor')
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Editor123!')
    await user.type(screen.getByLabelText(/Confirmar Contraseña/i), 'Editor123!')
    
    /* Simulación del click en el submit */
    await user.click(screen.getByRole('button', { name: /Registrar Usuario/i }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        username: 'editor_prueba',
        email: 'editor@fti.cu',
        ci: '01010100001',
        rol: 'editor',
        password: 'Editor123!',
      })
    )

    // La confirmación nunca se envía al backend.
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('confirmPassword')
  })

  it('CP-FE-02: rechaza CI con menos de 11 dígitos (clase inválida)', async () => {
    const onSubmit = vi.fn()
    const onValidacion = vi.fn()
    
    render(
      <UsuarioForm
        rolInicial="editor"
        onGuardar={onSubmit}
        onValidacion={onValidacion}
        itemEditando={null}
      />
    )

    const user = userEvent.setup()

    await user.type(screen.getByLabelText(/Nombre de Usuario/i), 'editor_prueba')
    await user.type(screen.getByLabelText(/Correo Electrónico/i), 'editor@fti.cu')
    await user.type(screen.getByLabelText(/Carnet de Identidad/i), '12345')
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Editor123!')
    await user.type(screen.getByLabelText(/Confirmar Contraseña/i), 'Editor123!')

    await user.click(screen.getByRole('button', { name: /Registrar Usuario/i }))

    expect(await screen.findByText(/11 dígitos/i)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(onValidacion).toHaveBeenCalledWith('Datos Incorrectos')
  })

  it('CP-FE-03: rechaza contraseñas que no coinciden (clase inválida)', async () => {
    const onSubmit = vi.fn()
    const onValidacion = vi.fn()
    
    render(
      <UsuarioForm
        rolInicial="editor"
        onGuardar={onSubmit}
        onValidacion={onValidacion}
        itemEditando={null}
      />
    )

    const user = userEvent.setup()

    await user.type(screen.getByLabelText(/Nombre de Usuario/i), 'editor_prueba')
    await user.type(screen.getByLabelText(/Correo Electrónico/i), 'editor@fti.cu')
    await user.type(screen.getByLabelText(/Carnet de Identidad/i), '01010100001')
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Editor123!')
    await user.type(screen.getByLabelText(/Confirmar Contraseña/i), 'Otra123!')

    await user.click(screen.getByRole('button', { name: /Registrar Usuario/i }))

    expect(await screen.findByText(/no coinciden/i)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(onValidacion).toHaveBeenCalledWith('Datos Incorrectos')
  })

  it('CP-FE-04: en edición permite guardar sin cambiar contraseña', async () => {
    const onSubmit = vi.fn()
    const itemEditando = {
      id: 1,
      username: 'editor1',
      email: 'e1@fti.cu',
      ci: '01010100001',
      rol: 'editor',
    }

    render(
      <UsuarioForm
        rolInicial="editor"
        onGuardar={onSubmit}
        onValidacion={vi.fn()}
        itemEditando={itemEditando}
      />
    )

    const user = userEvent.setup()

    const usernameInput = screen.getByLabelText(/Nombre de Usuario/i)
    await user.clear(usernameInput)
    await user.type(usernameInput, 'editor_mod')
    await user.click(screen.getByRole('button', { name: /Guardar Cambios/i }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    const payload = onSubmit.mock.calls[0][0]
    // Rama de edición con contraseña vacía: no se envía password.
    expect(payload.password).toBeUndefined()
    expect(payload.confirmPassword).toBeUndefined()
    expect(payload.username).toBe('editor_mod')
    expect(payload.rol).toBe('editor')
  })
})

describe('UsuarioForm - Caja blanca: camino básico de ramas del componente', () => {
  it('onValid en edición con contraseña nueva sí envía password y quita confirmPassword', async () => {
    // Cubre la rama falsa de: esEdicion && password vacío.
    const onSubmit = vi.fn()
    const itemEditando = {
      id: 2,
      username: 'admin1',
      email: 'admin1@fti.cu',
      ci: '02020200002',
      rol: 'admin',
    }

    render(
      <UsuarioForm
        rolInicial="admin"
        onGuardar={onSubmit}
        onValidacion={vi.fn()}
        itemEditando={itemEditando}
      />
    )
    const user = userEvent.setup()

    await user.type(screen.getByLabelText(/^Contraseña/i), 'Nueva123!')
    await user.type(screen.getByLabelText(/Confirmar Contraseña/i), 'Nueva123!')
    await user.click(screen.getByRole('button', { name: /Guardar Cambios/i }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        username: 'admin1',
        rol: 'admin',
        password: 'Nueva123!',
      })
    )
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('confirmPassword')
  })

  it('onInvalid se ejecuta cuando el formulario está vacío y muestra Datos Incorrectos', async () => {
    // Camino de error: handleSubmit deriva a onInvalid sin llamar onGuardar.
    const onSubmit = vi.fn()
    const onValidacion = vi.fn()
    render(
      <UsuarioForm
        rolInicial="editor"
        onGuardar={onSubmit}
        onValidacion={onValidacion}
        itemEditando={null}
      />
    )
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: /Registrar Usuario/i }))

    expect(await screen.findByText(/El nombre de usuario es obligatorio/i)).toBeInTheDocument()
    expect(onValidacion).toHaveBeenCalledWith('Datos Incorrectos')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('muestra los errores del backend debajo de los campos', async () => {
    // Cubre el useEffect que aplica erroresBackend con setError.
    render(
      <UsuarioForm
        rolInicial="editor"
        onGuardar={vi.fn()}
        onValidacion={vi.fn()}
        itemEditando={null}
        erroresBackend={{
          username: 'Ya existe un usuario con ese nombre de usuario.',
          ci: 'Ya existe un usuario con ese CI.',
        }}
      />
    )

    expect(
      await screen.findByText(/Ya existe un usuario con ese nombre de usuario/i)
    ).toBeInTheDocument()
    expect(await screen.findByText(/Ya existe un usuario con ese CI/i)).toBeInTheDocument()
  })

  it('PasswordInput alterna entre mostrar y ocultar contraseña', async () => {
    // Cubre las dos ramas de showPassword en PasswordInput.
    render(
      <UsuarioForm
        rolInicial="editor"
        onGuardar={vi.fn()}
        onValidacion={vi.fn()}
        itemEditando={null}
      />
    )
    const user = userEvent.setup()
    const passwordInput = screen.getByLabelText(/^Contraseña/i)

    expect(passwordInput).toHaveAttribute('type', 'password')
    // Existen dos botones (contraseña y confirmar); el primero es el de contraseña.
    await user.click(screen.getAllByRole('button', { name: 'Mostrar contraseña' })[0])
    expect(passwordInput).toHaveAttribute('type', 'text')
    await user.click(screen.getAllByRole('button', { name: 'Ocultar contraseña' })[0])
    expect(passwordInput).toHaveAttribute('type', 'password')
  })

  it('usa editor como rol por defecto cuando no se envía rolInicial', () => {
    // Cubre la rama falsa de (rolInicial || "editor").
    render(
      <UsuarioForm onGuardar={vi.fn()} onValidacion={vi.fn()} itemEditando={null} />
    )
    expect(screen.getByLabelText(/Rol/i)).toHaveValue('editor')
  })

  it('muestra error de rol cuando el usuario editado no tiene rol', async () => {
    // Cubre la rama (itemEditando?.rol || "") y la visualización de errors.rol.
    const onValidacion = vi.fn()
    render(
      <UsuarioForm
        rolInicial="editor"
        onGuardar={vi.fn()}
        onValidacion={onValidacion}
        itemEditando={{
          id: 3,
          username: 'sin_rol',
          email: 'sin_rol@fti.cu',
          ci: '04040400004',
        }}
      />
    )
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: /Guardar Cambios/i }))

    expect(await screen.findByText(/El rol es obligatorio/i)).toBeInTheDocument()
    expect(onValidacion).toHaveBeenCalledWith('Datos Incorrectos')
  })

  it('onInvalid no falla si no se pasa onValidacion', async () => {
    // Cubre la rama falsa de if (onValidacion).
    render(<UsuarioForm onGuardar={vi.fn()} itemEditando={null} />)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: /Registrar Usuario/i }))
    expect(
      await screen.findByText(/El nombre de usuario es obligatorio/i)
    ).toBeInTheDocument()
  })

  it('resetea el formulario cuando onGuardar devuelve true', async () => {
    // Cubre la rama verdadera del if (exito) en onValid.
    const onSubmit = vi.fn().mockResolvedValue(true)
    render(
      <UsuarioForm
        rolInicial="editor"
        onGuardar={onSubmit}
        onValidacion={vi.fn()}
        itemEditando={null}
      />
    )
    const user = userEvent.setup()

    await user.type(screen.getByLabelText(/Nombre de Usuario/i), 'usuario_ok')
    await user.type(screen.getByLabelText(/Correo Electrónico/i), 'ok@fti.cu')
    await user.type(screen.getByLabelText(/Carnet de Identidad/i), '03030300003')
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Editor123!')
    await user.type(screen.getByLabelText(/Confirmar Contraseña/i), 'Editor123!')
    await user.click(screen.getByRole('button', { name: /Registrar Usuario/i }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    await waitFor(() =>
      expect(screen.getByLabelText(/Nombre de Usuario/i)).toHaveValue('')
    )
  })
})
