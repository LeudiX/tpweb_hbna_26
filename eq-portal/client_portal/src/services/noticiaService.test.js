import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Pruebas de caja blanca sobre noticiaService.js.
 * Se simula apiClient y se verifican la adaptación de imágenes/enlaces,
 * la paginación y los caminos de error.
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
  actualizarNoticiaAdmin,
  crearNoticiaAdmin,
  eliminarNoticiaAdmin,
  eliminarNoticiasMasivo,
  obtenerNoticiaPorId,
  obtenerNoticias,
} from './noticiaService'

describe('noticiaService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('obtenerNoticias adapta imágenes relativas, absolutas y sin imagen', async () => {
    // Ramas de adaptarNoticia: imagen relative, http y ausente; respuesta paginada.
    apiClient.get.mockResolvedValue({
      data: {
        results: [
          { id: 1, titulo: 'A', imagen: '/media/a.jpg' },
          { id: 2, titulo: 'B', imagen: 'https://cdn/b.jpg' },
          { id: 3, titulo: 'C' },
        ],
        next: 'sig',
        previous: null,
      },
    })
    const res = await obtenerNoticias(3)
    expect(apiClient.get).toHaveBeenCalledWith('/noticias/noticias/?page=3')
    expect(res.noticias[0].imagen).toBe('http://localhost:8000/media/a.jpg')
    expect(res.noticias[0].enlace).toBe('/noticias/1')
    expect(res.noticias[1].imagen).toBe('https://cdn/b.jpg')
    expect(res.noticias[2].imagen).toContain('via.placeholder.com')
    expect(res.haySiguiente).toBe(true)
    expect(res.hayAnterior).toBe(false)
  })

  it('obtenerNoticias soporta respuesta sin paginar', async () => {
    // Rama data como arreglo directo.
    apiClient.get.mockResolvedValue({ data: [{ id: 5, titulo: 'Plana' }] })
    const res = await obtenerNoticias()
    expect(res.noticias).toHaveLength(1)
    expect(res.haySiguiente).toBe(false)
    expect(res.hayAnterior).toBe(false)
  })

  it('obtenerNoticias lanza error controlado si falla la API', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    apiClient.get.mockRejectedValue(new Error('boom'))
    await expect(obtenerNoticias()).rejects.toThrow(
      'Error al conectar con el servidor de noticias'
    )
  })

  it('obtenerNoticiaPorId adapta la noticia y relanza errores', async () => {
    apiClient.get.mockResolvedValue({
      data: { id: 9, titulo: 'Detalle', imagen: '/media/x.png' },
    })
    const noticia = await obtenerNoticiaPorId(9)
    expect(apiClient.get).toHaveBeenCalledWith('/noticias/noticias/9/')
    expect(noticia.enlace).toBe('/noticias/9')
    expect(noticia.imagen).toBe('http://localhost:8000/media/x.png')

    vi.spyOn(console, 'error').mockImplementation(() => {})
    const error = new Error('404')
    apiClient.get.mockRejectedValue(error)
    await expect(obtenerNoticiaPorId(99)).rejects.toThrow('404')
  })

  it('crearNoticiaAdmin arma FormData con imagen opcional', async () => {
    apiClient.post.mockResolvedValue({ data: { id: 10 } })
    const archivo = new File(['x'], 'foto.png', { type: 'image/png' })

    // Con imagen: se agrega el campo imagen.
    await crearNoticiaAdmin(
      { titulo: 'T', contenido: 'C', fecha: '2026-01-01' },
      archivo
    )
    const [url, formData, config] = apiClient.post.mock.calls[0]
    expect(url).toBe('/noticias/noticias/')
    expect(formData.get('titulo')).toBe('T')
    expect(formData.get('imagen')).toBe(archivo)
    expect(config).toEqual({ headers: { 'Content-Type': 'multipart/form-data' } })

    // Sin imagen: no se agrega el campo imagen.
    await crearNoticiaAdmin({ titulo: 'T2', contenido: 'C2', fecha: '2026-01-02' })
    expect(apiClient.post.mock.calls[1][1].get('imagen')).toBeNull()
  })

  it('actualizarNoticiaAdmin arma FormData y usa PUT', async () => {
    apiClient.put.mockResolvedValue({ data: { id: 10 } })
    const archivo = new File(['x'], 'foto.png', { type: 'image/png' })
    await actualizarNoticiaAdmin(10, { titulo: 'T', contenido: 'C', fecha: '2026-01-01' }, archivo)
    const [url, formData, config] = apiClient.put.mock.calls[0]
    expect(url).toBe('/noticias/noticias/10/')
    expect(formData.get('imagen')).toBe(archivo)
    expect(config.headers['Content-Type']).toBe('multipart/form-data')

    await actualizarNoticiaAdmin(10, { titulo: 'T', contenido: 'C', fecha: '2026-01-01' })
    expect(apiClient.put.mock.calls[1][1].get('imagen')).toBeNull()
  })

  it('eliminarNoticiaAdmin y eliminarNoticiasMasivo llaman a los endpoints', async () => {
    apiClient.delete.mockResolvedValue({})
    apiClient.post.mockResolvedValue({ data: { ok: true } })
    await eliminarNoticiaAdmin(4)
    expect(apiClient.delete).toHaveBeenCalledWith('/noticias/noticias/4/')
    await expect(eliminarNoticiasMasivo([1, 2])).resolves.toEqual({ ok: true })
    expect(apiClient.post).toHaveBeenCalledWith('/noticias/noticias/bulk-delete/', {
      ids: [1, 2],
    })
  })
})
