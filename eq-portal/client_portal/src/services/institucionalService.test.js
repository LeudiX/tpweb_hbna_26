import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Pruebas de caja blanca sobre institucionalService.js.
 * Se simula apiClient para cubrir CRUD de centros, FEU, departamentos y
 * consejo, incluyendo el armado de FormData y la adaptación de fotos.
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
} from './institucionalService'

describe('institucionalService - Centros', () => {
  beforeEach(() => vi.clearAllMocks())

  it('obtenerCentros soporta respuesta paginada y plana', async () => {
    apiClient.get.mockResolvedValueOnce({
      data: { results: [{ id: 1 }], next: 'x', previous: null },
    })
    await expect(obtenerCentros(2)).resolves.toEqual({
      centros: [{ id: 1 }],
      haySiguiente: true,
      hayAnterior: false,
    })
    expect(apiClient.get).toHaveBeenCalledWith('/institucional/centros/?page=2')

    apiClient.get.mockResolvedValueOnce({ data: [{ id: 2 }] })
    await expect(obtenerCentros()).resolves.toEqual({
      centros: [{ id: 2 }],
      haySiguiente: false,
      hayAnterior: false,
    })
  })

  it('CRUD de centros usa los endpoints correctos', async () => {
    apiClient.post.mockResolvedValue({ data: { id: 1 } })
    apiClient.put.mockResolvedValue({ data: { id: 1, nombre: 'Editado' } })
    apiClient.delete.mockResolvedValue({})
    await expect(crearCentro({ nombre: 'C' })).resolves.toEqual({ id: 1 })
    expect(apiClient.post).toHaveBeenCalledWith('/institucional/centros/', { nombre: 'C' })
    await expect(actualizarCentro(1, { nombre: 'Editado' })).resolves.toEqual({
      id: 1,
      nombre: 'Editado',
    })
    expect(apiClient.put).toHaveBeenCalledWith('/institucional/centros/1/', {
      nombre: 'Editado',
    })
    await eliminarCentro(1)
    expect(apiClient.delete).toHaveBeenCalledWith('/institucional/centros/1/')
    apiClient.post.mockResolvedValue({ data: { deleted: 2 } })
    await expect(eliminarCentrosMasivo([1, 2])).resolves.toEqual({ deleted: 2 })
    expect(apiClient.post).toHaveBeenCalledWith('/institucional/centros/bulk-delete/', {
      ids: [1, 2],
    })
  })
})

describe('institucionalService - FEU', () => {
  beforeEach(() => vi.clearAllMocks())

  it('obtenerFeu soporta paginación y arreglo plano', async () => {
    apiClient.get.mockResolvedValueOnce({
      data: { results: [{ id: 1 }], next: null, previous: 'p' },
    })
    await expect(obtenerFeu()).resolves.toEqual({
      feu: [{ id: 1 }],
      haySiguiente: false,
      hayAnterior: true,
    })
    apiClient.get.mockResolvedValueOnce({ data: [{ id: 2 }] })
    await expect(obtenerFeu(3)).resolves.toEqual({
      feu: [{ id: 2 }],
      haySiguiente: false,
      hayAnterior: false,
    })
  })

  it('CRUD de FEU usa los endpoints correctos', async () => {
    apiClient.post.mockResolvedValueOnce({ data: { id: 1 } })
    await expect(crearFeu({ nombre: 'A' })).resolves.toEqual({ id: 1 })
    expect(apiClient.post).toHaveBeenCalledWith('/institucional/feu/', { nombre: 'A' })
    apiClient.put.mockResolvedValue({ data: { id: 1 } })
    await expect(actualizarFeu(1, { nombre: 'B' })).resolves.toEqual({ id: 1 })
    expect(apiClient.put).toHaveBeenCalledWith('/institucional/feu/1/', { nombre: 'B' })
    apiClient.delete.mockResolvedValue({})
    await eliminarFeu(1)
    expect(apiClient.delete).toHaveBeenCalledWith('/institucional/feu/1/')
    apiClient.post.mockResolvedValue({ data: { ok: 1 } })
    await expect(eliminarFEUMasivo([1])).resolves.toEqual({ ok: 1 })
    expect(apiClient.post).toHaveBeenCalledWith('/institucional/feu/bulk-delete/', {
      ids: [1],
    })
  })
})

describe('institucionalService - Departamentos', () => {
  beforeEach(() => vi.clearAllMocks())

  it('obtenerDepartamentos soporta ambos formatos', async () => {
    apiClient.get.mockResolvedValueOnce({
      data: { results: [{ id: 1 }], next: 'x', previous: 'y' },
    })
    await expect(obtenerDepartamentos(4)).resolves.toEqual({
      departamentos: [{ id: 1 }],
      haySiguiente: true,
      hayAnterior: true,
    })
    apiClient.get.mockResolvedValueOnce({ data: [{ id: 2 }] })
    await expect(obtenerDepartamentos()).resolves.toEqual({
      departamentos: [{ id: 2 }],
      haySiguiente: false,
      hayAnterior: false,
    })
  })

  it('CRUD de departamentos usa los endpoints correctos', async () => {
    apiClient.post.mockResolvedValue({ data: { id: 1 } })
    await expect(crearDepartamento({ nombre: 'D' })).resolves.toEqual({ id: 1 })
    expect(apiClient.post).toHaveBeenCalledWith('/institucional/departamentos/', {
      nombre: 'D',
    })
    apiClient.put.mockResolvedValue({ data: { id: 1 } })
    await expect(actualizarDepartamento(1, { nombre: 'D2' })).resolves.toEqual({ id: 1 })
    expect(apiClient.put).toHaveBeenCalledWith('/institucional/departamentos/1/', {
      nombre: 'D2',
    })
    apiClient.delete.mockResolvedValue({})
    await eliminarDepartamento(1)
    expect(apiClient.delete).toHaveBeenCalledWith('/institucional/departamentos/1/')
    apiClient.post.mockResolvedValue({ data: { ok: true } })
    await expect(eliminarDepartamentosMasivo([1, 2])).resolves.toEqual({ ok: true })
    expect(apiClient.post).toHaveBeenCalledWith(
      '/institucional/departamentos/bulk-delete/',
      { ids: [1, 2] }
    )
  })
})

describe('institucionalService - Consejo', () => {
  beforeEach(() => vi.clearAllMocks())

  it('crearConsejo arma FormData con y sin foto', async () => {
    apiClient.post.mockResolvedValue({ data: { id: 1 } })
    const foto = new File(['x'], 'f.jpg', { type: 'image/jpeg' })
    await expect(
      crearConsejo({ nombre: 'N', correo: 'n@fti.cu', cargo: 'Decano' }, foto)
    ).resolves.toEqual({ id: 1 })
    const [url, formData, config] = apiClient.post.mock.calls[0]
    expect(url).toBe('/institucional/consejo/')
    expect(formData.get('nombre')).toBe('N')
    expect(formData.get('foto')).toBe(foto)
    expect(config.headers['Content-Type']).toBe('multipart/form-data')

    await crearConsejo({ nombre: 'N2', correo: 'n2@fti.cu', cargo: 'Vicedecano' })
    expect(apiClient.post.mock.calls[1][1].get('foto')).toBeNull()
  })

  it('actualizarConsejo arma FormData con y sin foto', async () => {
    apiClient.put.mockResolvedValue({ data: { id: 2 } })
    const foto = new File(['x'], 'f.jpg', { type: 'image/jpeg' })
    await actualizarConsejo(2, { nombre: 'N', correo: 'n@fti.cu', cargo: 'Cargo' }, foto)
    const [url, formData, config] = apiClient.put.mock.calls[0]
    expect(url).toBe('/institucional/consejo/2/')
    expect(formData.get('foto')).toBe(foto)
    expect(config.headers['Content-Type']).toBe('multipart/form-data')

    await actualizarConsejo(2, { nombre: 'N', correo: 'n@fti.cu', cargo: 'Cargo' })
    expect(apiClient.put.mock.calls[1][1].get('foto')).toBeNull()
  })

  it('obtenerConsejo adapta fotos relativas, absolutas y ausentes', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        results: [
          { id: 1, nombre: 'A', foto: '/media/a.jpg' },
          { id: 2, nombre: 'B', foto: 'https://cdn/b.jpg' },
          { id: 3, nombre: 'C' },
        ],
        next: null,
        previous: null,
      },
    })
    const res = await obtenerConsejo(2)
    expect(apiClient.get).toHaveBeenCalledWith('/institucional/consejo/?page=2')
    expect(res.consejo[0].foto).toBe('http://localhost:8000/media/a.jpg')
    expect(res.consejo[1].foto).toBe('https://cdn/b.jpg')
    expect(res.consejo[2].foto).toContain('via.placeholder.com')
    expect(res.haySiguiente).toBe(false)
    expect(res.hayAnterior).toBe(false)
  })

  it('obtenerConsejo soporta respuesta plana', async () => {
    apiClient.get.mockResolvedValue({ data: [{ id: 1, nombre: 'A' }] })
    const res = await obtenerConsejo()
    expect(res.consejo).toHaveLength(1)
    expect(res.haySiguiente).toBe(false)
  })

  it('eliminarConsejo y eliminarConsejoMasivo llaman a los endpoints', async () => {
    apiClient.delete.mockResolvedValue({})
    await eliminarConsejo(3)
    expect(apiClient.delete).toHaveBeenCalledWith('/institucional/consejo/3/')
    apiClient.post.mockResolvedValue({ data: { deleted: 1 } })
    await expect(eliminarConsejoMasivo([3])).resolves.toEqual({ deleted: 1 })
    expect(apiClient.post).toHaveBeenCalledWith('/institucional/consejo/bulk-delete/', {
      ids: [3],
    })
  })
})
