import { describe, expect, it } from 'vitest'
import { schemaEvento, schemaNoticia } from './contentSchema'

/**
 * Pruebas de caja blanca sobre los esquemas Zod de contenido.
 * Se recorren las ramas válidas e inválidas de cada regla de validación.
 */
describe('schemaNoticia', () => {
  it('acepta noticia válida', () => {
    expect(
      schemaNoticia.safeParse({
        titulo: 'Título válido',
        contenido: 'Contenido suficientemente largo para pasar.',
        fecha: '2026-01-01',
      }).success
    ).toBe(true)
  })

  it('rechaza título corto, contenido corto y fecha vacía', () => {
    const res = schemaNoticia.safeParse({
      titulo: 'abc',
      contenido: 'corto',
      fecha: '',
    })
    expect(res.success).toBe(false)
    expect(res.error.issues.map((i) => i.message)).toEqual(
      expect.arrayContaining([
        'El título debe tener al menos 5 caracteres',
        'El contenido debe tener al menos 20 caracteres',
        'La fecha es obligatoria',
      ])
    )
  })
})

describe('schemaEvento', () => {
  it('acepta evento válido', () => {
    expect(
      schemaEvento.safeParse({
        titulo: 'Evento válido',
        fecha_evento: '2026-02-01',
        lugar: 'Aula 1',
        objetivo: 'Objetivo suficientemente largo.',
      }).success
    ).toBe(true)
  })

  it('rechaza campos inválidos de evento', () => {
    const res = schemaEvento.safeParse({
      titulo: 'abc',
      fecha_evento: '',
      lugar: 'A',
      objetivo: 'corto',
    })
    expect(res.success).toBe(false)
    expect(res.error.issues.map((i) => i.message)).toEqual(
      expect.arrayContaining([
        'El título debe tener al menos 5 caracteres',
        'La fecha del evento es obligatoria',
        'El lugar es obligatorio',
        'El objetivo debe tener al menos 10 caracteres',
      ])
    )
  })
})
