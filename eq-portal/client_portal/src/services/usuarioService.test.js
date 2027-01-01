import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Pruebas de caja blanca sobre usuarioService.js.
 * Se simula apiClient con vi.mock para recorrer los caminos de éxito y
 * de error (try/catch) de cada función sin hacer peticiones HTTP reales.
 */
vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

import apiClient from './apiClient'
import {
  actualizarUsuario,
  crearUsuario,
  eliminarUsuario,
  eliminarUsuariosMasivo,
  obtenerUsuarios,
} from './usuarioService'

describe('usuarioService - caminos de éxito', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('obtenerUsuarios devuelve lista paginada y agrega filtro de rol', async () => {
    // Rama paginada (results, next, previous presentes).
    apiClient.get.mockResolvedValue({
      data: { results: [{ id: 1 }], next: 'url', previous: null },
    })
    const resultado = await obtenerUsuarios(2, 'admin')
    expect(apiClient.get).toHaveBeenCalledWith('/usuarios/?page=2&rol=admin')
    expect(resultado).toEqual({
      usuarios: [{ id: 1 }],
      haySiguiente: true,
      hayAnterior: false,
    })
  })

  it('obtenerUsuarios soporta respuesta sin paginar y rol "all"', async () => {
    // Rama no paginada: data es directamente un arreglo.
    apiClient.get.mockResolvedValue({ data: [{ id: 1 }, { id: 2 }] })
    const resultado = await obtenerUsuarios(1, 'all')
    expect(apiClient.get).toHaveBeenCalledWith('/usuarios/?page=1')
    expect(resultado.usuarios).toHaveLength(2)
    expect(resultado.haySiguiente).toBe(false)
    expect(resultado.hayAnterior).toBe(false)
  })

  it('crearUsuario hace POST y devuelve los datos', async () => {
    apiClient.post.mockResolvedValue({ data: { id: 3 } })
    const datos = { username: 'nuevo' }
    await expect(crearUsuario(datos)).resolves.toEqual({ id: 3 })
    expect(apiClient.post).toHaveBeenCalledWith('/usuarios/', datos)
  })

  it('eliminarUsuario hace DELETE por id', async () => {
    apiClient.delete.mockResolvedValue({})
    await eliminarUsuario(5)
    expect(apiClient.delete).toHaveBeenCalledWith('/usuarios/5/')
  })

  it('actualizarUsuario hace PATCH y devuelve los datos', async () => {
    apiClient.patch.mockResolvedValue({ data: { id: 5, username: 'mod' } })
    const datos = { username: 'mod' }
    await expect(actualizarUsuario(5, datos)).resolves.toEqual({
      id: 5,
      username: 'mod',
    })
    expect(apiClient.patch).toHaveBeenCalledWith('/usuarios/5/', datos)
  })

  it('eliminarUsuariosMasivo hace POST a bulk-delete', async () => {
    apiClient.post.mockResolvedValue({ data: { deleted: 2 } })
    const ids = [1, 2]
    await expect(eliminarUsuariosMasivo(ids)).resolves.toEqual({ deleted: 2 })
    expect(apiClient.post).toHaveBeenCalledWith('/usuarios/bulk-delete/', { ids })
  })
})

describe('usuarioService - caminos de error (catch)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Evita llenar la salida de consola durante las pruebas de error.
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('obtenerUsuarios relanza el error de la API', async () => {
    const error = new Error('fallo get')
    apiClient.get.mockRejectedValue(error)
    await expect(obtenerUsuarios()).rejects.toThrow('fallo get')
  })

  it('crearUsuario relanza el error de la API', async () => {
    const error = new Error('fallo post')
    apiClient.post.mockRejectedValue(error)
    await expect(crearUsuario({})).rejects.toThrow('fallo post')
  })

  it('eliminarUsuario relanza el error de la API', async () => {
    const error = new Error('fallo delete')
    apiClient.delete.mockRejectedValue(error)
    await expect(eliminarUsuario(1)).rejects.toThrow('fallo delete')
  })

  it('actualizarUsuario relanza el error de la API', async () => {
    const error = new Error('fallo patch')
    apiClient.patch.mockRejectedValue(error)
    await expect(actualizarUsuario(1, {})).rejects.toThrow('fallo patch')
  })

  it('eliminarUsuariosMasivo relanza el error de la API', async () => {
    const error = new Error('fallo masivo')
    apiClient.post.mockRejectedValue(error)
    await expect(eliminarUsuariosMasivo([1])).rejects.toThrow('fallo masivo')
  })
})
