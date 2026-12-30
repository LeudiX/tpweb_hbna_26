import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Pruebas de caja blanca sobre apiClient.js.
 * Se simula Axios para capturar los interceptores de petición y respuesta
 * y recorrer: rutas públicas/privadas, refresh exitoso, cola de peticiones
 * simultáneas y fallo del refresh.
 */
const mocks = vi.hoisted(() => {
  const handlers = { request: null, response: null }
  const instance = vi.fn((config) => Promise.resolve({ data: { retried: config } }))
  instance.defaults = { baseURL: 'http://localhost:8000/api' }
  instance.interceptors = {
    request: {
      use: (ok, error) => {
        handlers.request = { ok, error }
      },
    },
    response: {
      use: (ok, error) => {
        handlers.response = { ok, error }
      },
    },
  }
  const axiosMock = {
    create: vi.fn(() => instance),
    post: vi.fn(),
  }
  return { handlers, instance, axiosMock }
})

vi.mock('axios', () => ({ default: mocks.axiosMock }))

async function cargarCliente() {
  vi.resetModules()
  mocks.axiosMock.create.mockClear()
  mocks.instance.mockClear()
  const modulo = await import('./apiClient')
  return {
    apiClient: modulo.default,
    requestOk: mocks.handlers.request.ok,
    requestError: mocks.handlers.request.error,
    responseOk: mocks.handlers.response.ok,
    responseError: mocks.handlers.response.error,
  }
}

describe('apiClient', () => {
  beforeEach(() => {
    localStorage.clear()
    mocks.axiosMock.post.mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('crea la instancia con la configuración base esperada', async () => {
    await cargarCliente()
    expect(mocks.axiosMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        baseURL: 'http://localhost:8000/api',
        timeout: 10000,
        headers: { 'Content-Type': 'application/json' },
      })
    )
  })

  it('interceptor de petición adjunta token en GET privado y escritura, no en GET público', async () => {
    localStorage.setItem('access_token', 'abc')
    const { requestOk, requestError } = await cargarCliente()

    // GET público: no se adjunta Authorization.
    const publica = requestOk({ method: 'get', url: '/noticias/noticias/', headers: {} })
    expect(publica.headers.Authorization).toBeUndefined()

    // GET privado: sí se adjunta.
    const privada = requestOk({ method: 'get', url: '/usuarios/', headers: {} })
    expect(privada.headers.Authorization).toBe('Bearer abc')

    // POST: siempre adjunta.
    const escritura = requestOk({ method: 'post', url: '/noticias/noticias/', headers: {} })
    expect(escritura.headers.Authorization).toBe('Bearer abc')

    // Sin token no se adjunta header.
    localStorage.clear()
    const sinToken = requestOk({ method: 'get', url: '/usuarios/', headers: {} })
    expect(sinToken.headers.Authorization).toBeUndefined()

    // Error del interceptor se propaga.
    const err = new Error('x')
    await expect(requestError(err)).rejects.toBe(err)
  })

  it('interceptor de respuesta devuelve la respuesta exitosa sin cambios', async () => {
    const { responseOk } = await cargarCliente()
    const respuesta = { data: { ok: true } }
    expect(responseOk(respuesta)).toBe(respuesta)
  })

  it('rechaza errores que no son 401, con _retry o sin Authorization', async () => {
    const { responseError } = await cargarCliente()
    const error500 = { response: { status: 500 }, config: { headers: {} } }
    await expect(responseError(error500)).rejects.toBe(error500)

    const error401SinToken = { response: { status: 401 }, config: { headers: {} } }
    await expect(responseError(error401SinToken)).rejects.toBe(error401SinToken)

    const errorReintento = {
      response: { status: 401 },
      config: { _retry: true, headers: { Authorization: 'Bearer x' } },
    }
    await expect(responseError(errorReintento)).rejects.toBe(errorReintento)
  })

  it('renueva el token ante 401 y reintenta la petición original', async () => {
    localStorage.setItem('refresh_token', 'refresh-1')
    mocks.axiosMock.post.mockResolvedValue({ data: { access: 'nuevo-token' } })
    const { responseError } = await cargarCliente()

    const original = {
      method: 'get',
      url: '/usuarios/',
      headers: { Authorization: 'Bearer viejo' },
    }
    const error = { response: { status: 401 }, config: original }

    await responseError(error)

    expect(mocks.axiosMock.post).toHaveBeenCalledWith(
      'http://localhost:8000/api/token/refresh/',
      { refresh: 'refresh-1' }
    )
    expect(localStorage.getItem('access_token')).toBe('nuevo-token')
    expect(original._retry).toBe(true)
    expect(original.headers.Authorization).toBe('Bearer nuevo-token')
    expect(mocks.instance).toHaveBeenCalledWith(original)
  })

  it('encola peticiones simultáneas mientras hay un refresh en curso', async () => {
    localStorage.setItem('refresh_token', 'refresh-1')
    let resolverRefresh
    mocks.axiosMock.post.mockReturnValue(
      new Promise((resolve) => {
        resolverRefresh = resolve
      })
    )
    const { responseError } = await cargarCliente()

    const primera = { headers: { Authorization: 'Bearer viejo' } }
    const segunda = { headers: { Authorization: 'Bearer viejo' } }

    const promesa1 = responseError({ response: { status: 401 }, config: primera })
    // Segunda petición entra cuando isRefreshing ya es true: queda en cola.
    const promesa2 = responseError({ response: { status: 401 }, config: segunda })

    resolverRefresh({ data: { access: 'token-compartido' } })
    await Promise.all([promesa1, promesa2])

    expect(segunda.headers.Authorization).toBe('Bearer token-compartido')
    expect(mocks.instance).toHaveBeenCalledWith(segunda)
  })

  it('limpia sesión y redirige al login si el refresh falla', async () => {
    localStorage.setItem('refresh_token', 'refresh-1')
    localStorage.setItem('access_token', 'viejo')
    localStorage.setItem('user_data', '{}')
    const errorRefresh = new Error('refresh inválido')
    mocks.axiosMock.post.mockRejectedValue(errorRefresh)
    const { responseError } = await cargarCliente()

    // Evitamos que jsdom intente navegar realmente.
    delete window.location
    window.location = { href: '' }

    const original = { headers: { Authorization: 'Bearer viejo' } }
    await expect(
      responseError({ response: { status: 401 }, config: original })
    ).rejects.toBe(errorRefresh)

    expect(localStorage.getItem('access_token')).toBeNull()
    expect(localStorage.getItem('refresh_token')).toBeNull()
    expect(localStorage.getItem('user_data')).toBeNull()
    expect(window.location.href).toBe('/login')
  })

  it('falla el refresh si no hay refresh_token almacenado', async () => {
    const { responseError } = await cargarCliente()
    delete window.location
    window.location = { href: '' }
    const original = { headers: { Authorization: 'Bearer viejo' } }
    await expect(
      responseError({ response: { status: 401 }, config: original })
    ).rejects.toThrow('No hay refresh token')
    expect(window.location.href).toBe('/login')
  })
})
