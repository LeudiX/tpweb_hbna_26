import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

const loginMock = vi.hoisted(() => vi.fn())
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ login: loginMock }),
}))

import Login from './Login'

/**
 * Pruebas de caja blanca de la página de Login.
 * Se cubren: validación del esquema, login exitoso, credenciales inválidas,
 * excepción de conexión y estado de carga del botón.
 */
describe('Login', () => {
  it('muestra errores de validación si el formulario está vacío', async () => {
    const { container } = render(<Login />)
    fireEvent.submit(container.querySelector('form'))
    expect(await screen.findByText('El usuario es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument()
    expect(loginMock).not.toHaveBeenCalled()
  })

  it('inicia sesión correctamente y limpia error global', async () => {
    loginMock.mockResolvedValue(true)
    const { container } = render(<Login />)
    const user = userEvent.setup()

    await user.type(container.querySelector('input[type="text"]'), 'ana')
    await user.type(screen.getByPlaceholderText(/Mín. 8/i), 'Secreta1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))

    await waitFor(() =>
      expect(loginMock).toHaveBeenCalledWith('ana', 'Secreta1!')
    )
    expect(screen.queryByText(/Credenciales incorrectas/i)).toBeNull()
    expect(screen.getByRole('button', { name: 'Iniciar Sesión' })).not.toBeDisabled()
  })

  it('muestra error global si las credenciales son incorrectas', async () => {
    loginMock.mockResolvedValue(false)
    const { container } = render(<Login />)
    const user = userEvent.setup()
    await user.type(container.querySelector('input[type="text"]'), 'ana')
    await user.type(screen.getByPlaceholderText(/Mín. 8/i), 'mala')
    await user.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))
    expect(
      await screen.findByText('Credenciales incorrectas. Verifica tu usuario y contraseña.')
    ).toBeInTheDocument()
  })

  it('muestra error de conexión si login lanza excepción', async () => {
    loginMock.mockRejectedValue(new Error('red'))
    const { container } = render(<Login />)
    const user = userEvent.setup()
    await user.type(container.querySelector('input[type="text"]'), 'ana')
    await user.type(screen.getByPlaceholderText(/Mín. 8/i), 'Secreta1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))
    expect(
      await screen.findByText('Error de conexión. Revisa tu red.')
    ).toBeInTheDocument()
  })

  it('deshabilita el botón y muestra Procesando mientras espera', async () => {
    let resolver
    loginMock.mockReturnValue(
      new Promise((resolve) => {
        resolver = resolve
      })
    )
    const { container } = render(<Login />)
    const user = userEvent.setup()
    await user.type(container.querySelector('input[type="text"]'), 'ana')
    await user.type(screen.getByPlaceholderText(/Mín. 8/i), 'Secreta1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))

    const boton = screen.getByRole('button', { name: 'Procesando...' })
    expect(boton).toBeDisabled()
    resolver(true)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Iniciar Sesión' })).not.toBeDisabled()
    )
  })
})
