import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Pruebas de caja blanca sobre eventoService.js.
 * Se simula apiClient para recorrer los caminos de respuesta paginada,
 * respuesta plana y error de red sin peticiones reales.
 */
vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

import apiClient from './apiClient'
import {
  actualizarEventoAdmin,
  crearEventoAdmin,
  eliminarEventoAdmin,
  eliminarEventosMasivo,
  obtenerEventos,
} from './eventoService'

describe('eventoService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('obtenerEventos devuelve la respuesta paginada', async () => {
    // Rama paginada: results + next + previous.
    apiClient.get.mockResolvedValue({
      data: { results: [{ id: 1 }], next: 'sig', previous: 'ant', count: 10 },
    })
    const res = await obtenerEventos(2)
    expect(apiClient.get).toHaveBeenCalledWith('/noticias/eventos/?page=2')
    expect(res).toEqual({
      eventos: [{ id: 1 }],
      haySiguiente: true,
      hayAnterior: true,
      total: 10,
    })
  })

  it('obtenerEventos usa la longitud de results si no viene count', async () => {
    apiClient.get.mockResolvedValue({
      data: { results: [{ id: 1 }, { id: 2 }], next: null, previous: null },
    })
    const res = await obtenerEventos(1)
    expect(res.total).toBe(2)
  })

  it('obtenerEventos soporta arreglo plano y datos inválidos', async () => {
    // Rama no paginada y rama de dato no arreglo.
    apiClient.get.mockResolvedValueOnce({ data: [{ id: 1 }, { id: 2 }] })
    await expect(obtenerEventos()).resolves.toEqual({
      eventos: [{ id: 1 }, { id: 2 }],
      haySiguiente: false,
      hayAnterior: false,
      total: 2,
    })

    apiClient.get.mockResolvedValueOnce({ data: null })
    await expect(obtenerEventos()).resolves.toEqual({
      eventos: [],
      haySiguiente: false,
      hayAnterior: false,
      total: 0,
    })
  })

  it('obtenerEventos lanza un error en español ante fallo de red', async () => {
    // Rama catch del servicio.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    apiClient.get.mockRejectedValue(new Error('offline'))
    await expect(obtenerEventos()).rejects.toThrow(
      'Error al conectar con el servidor de eventos'
    )
  })

  it('crearEventoAdmin hace POST y devuelve los datos', async () => {
    apiClient.post.mockResolvedValue({ data: { id: 4 } })
    await expect(crearEventoAdmin({ titulo: 'Evento' })).resolves.toEqual({ id: 4 })
    expect(apiClient.post).toHaveBeenCalledWith('/noticias/eventos/', { titulo: 'Evento' })
  })

  it('eliminarEventoAdmin hace DELETE por id', async () => {
    apiClient.delete.mockResolvedValue({})
    await eliminarEventoAdmin(7)
    expect(apiClient.delete).toHaveBeenCalledWith('/noticias/eventos/7/')
  })

  it('actualizarEventoAdmin hace PUT y devuelve los datos', async () => {
    apiClient.put.mockResolvedValue({ data: { id: 7, titulo: 'Editado' } })
    await expect(actualizarEventoAdmin(7, { titulo: 'Editado' })).resolves.toEqual({
      id: 7,
      titulo: 'Editado',
    })
    expect(apiClient.put).toHaveBeenCalledWith('/noticias/eventos/7/', { titulo: 'Editado' })
  })

  it('eliminarEventosMasivo hace POST a bulk-delete', async () => {
    apiClient.post.mockResolvedValue({ data: { deleted: 2 } })
    await expect(eliminarEventosMasivo([1, 2])).resolves.toEqual({ deleted: 2 })
    expect(apiClient.post).toHaveBeenCalledWith('/noticias/eventos/bulk-delete/', {
      ids: [1, 2],
    })
  })
})
