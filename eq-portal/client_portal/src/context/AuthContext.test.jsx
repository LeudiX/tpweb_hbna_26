import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Pruebas de caja blanca sobre AuthContext.
 * Se simula apiClient y react-router para probar: hidratación desde
 * localStorage (válida y corrupta), login exitoso/fallido, decode JWT,
 * logout y uso del contexto.
 */
vi.mock('../services/apiClient', () => ({
  default: {
    post: vi.fn(),
  },
}))

const navigateMock = vi.fn()
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}))

import apiClient from '../services/apiClient'
import { AuthProvider, useAuth } from './AuthContext'

function tokenFalso(payload) {
  const base64 = btoa(JSON.stringify(payload))
  return `cabecera.${base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.firma`
}

function Consumidor() {
  const { user, loading, login, logout } = useAuth()
  return (
    <div>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="user">{user ? `${user.username}-${user.rol}` : 'null'}</span>
      <button onClick={() => login('ana', 'Secreta1!')}>Login</button>
      <button onClick={logout}>Logout</button>
      <button onClick={() => login('falla', 'x')}>Login malo</button>
    </div>
  )
}

function renderizar() {
  return render(
    <AuthProvider>
      <Consumidor />
    </AuthProvider>
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear()
    navigateMock.mockClear()
    apiClient.post.mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('inicia sin usuario y termina loading si no hay datos guardados', () => {
    renderizar()
    expect(screen.getByTestId('loading')).toHaveTextContent('false')
    expect(screen.getByTestId('user')).toHaveTextContent('null')
  })

  it('hidrata el usuario desde localStorage cuando hay token y user_data', () => {
    localStorage.setItem('access_token', 'token')
    localStorage.setItem('user_data', JSON.stringify({ username: 'admin', rol: 'admin' }))
    renderizar()
    expect(screen.getByTestId('user')).toHaveTextContent('admin-admin')
  })

  it('si user_data está corrupto deja el usuario en null', () => {
    // Rama catch de JSON.parse.
    localStorage.setItem('access_token', 'token')
    localStorage.setItem('user_data', '{invalido')
    renderizar()
    expect(screen.getByTestId('user')).toHaveTextContent('null')
  })

  it('login exitoso guarda tokens, decodifica JWT, navega y actualiza usuario', async () => {
    const access = tokenFalso({ username: 'ana', rol: 'editor' })
    apiClient.post.mockResolvedValue({ data: { access, refresh: 'refresh-1' } })
    renderizar()

    await act(async () => {
      screen.getByRole('button', { name: 'Login' }).click()
    })

    await waitFor(() =>
      expect(screen.getByTestId('user')).toHaveTextContent('ana-editor')
    )
    expect(apiClient.post).toHaveBeenCalledWith('/token/', {
      username: 'ana',
      password: 'Secreta1!',
    })
    expect(localStorage.getItem('access_token')).toBe(access)
    expect(localStorage.getItem('refresh_token')).toBe('refresh-1')
    expect(JSON.parse(localStorage.getItem('user_data'))).toEqual({
      username: 'ana',
      rol: 'editor',
    })
    expect(navigateMock).toHaveBeenCalledWith('/dashboard')
  })

  it('login fallido no guarda tokens y retorna false', async () => {
    apiClient.post.mockRejectedValue(new Error('401'))
    renderizar()
    await act(async () => {
      screen.getByRole('button', { name: 'Login malo' }).click()
    })
    await waitFor(() => expect(apiClient.post).toHaveBeenCalled())
    expect(localStorage.getItem('access_token')).toBeNull()
    expect(navigateMock).not.toHaveBeenCalled()
    expect(screen.getByTestId('user')).toHaveTextContent('null')
  })

  it('logout limpia localStorage, usuario y navega al login', async () => {
    localStorage.setItem('access_token', 't')
    localStorage.setItem('refresh_token', 'r')
    localStorage.setItem('user_data', JSON.stringify({ username: 'ana', rol: 'admin' }))
    renderizar()
    expect(screen.getByTestId('user')).toHaveTextContent('ana-admin')

    await act(async () => {
      screen.getByRole('button', { name: 'Logout' }).click()
    })
    expect(screen.getByTestId('user')).toHaveTextContent('null')
    expect(localStorage.getItem('access_token')).toBeNull()
    expect(localStorage.getItem('refresh_token')).toBeNull()
    expect(localStorage.getItem('user_data')).toBeNull()
    expect(navigateMock).toHaveBeenCalledWith('/login')
  })

  it('useAuth fuera del proveedor devuelve undefined', () => {
    function Suelto() {
      return <span data-testid="sin">{String(useAuth())}</span>
    }
    render(<Suelto />)
    expect(screen.getByTestId('sin')).toHaveTextContent('undefined')
  })
})
