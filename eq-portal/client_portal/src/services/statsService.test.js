import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Pruebas de caja blanca sobre statsService.js.
 * Se simulan el camino de éxito y el catch del servicio de estadísticas.
 */
vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
  },
}))

import apiClient from './apiClient'
import { obtenerEstadisticas } from './statsService'

describe('statsService', () => {
  beforeEach(() => vi.clearAllMocks())

  it('obtenerEstadisticas devuelve los datos del endpoint', async () => {
    apiClient.get.mockResolvedValue({ data: { kpis: { total_noticias: 5 } } })
    await expect(obtenerEstadisticas()).resolves.toEqual({
      kpis: { total_noticias: 5 },
    })
    expect(apiClient.get).toHaveBeenCalledWith('/estadisticas/')
  })

  it('obtenerEstadisticas relanza el error de la API', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const error = new Error('500')
    apiClient.get.mockRejectedValue(error)
    await expect(obtenerEstadisticas()).rejects.toThrow('500')
  })
})
