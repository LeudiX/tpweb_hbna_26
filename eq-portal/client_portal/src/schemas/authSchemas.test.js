import { describe, expect, it } from 'vitest'
import { schemaEditarUsuario, schemaLogin, schemaRegistro } from './authSchemas'

/**
 * Pruebas de caja blanca por camino básico sobre los esquemas Zod.
 * Cada rama de validación (obligatoriedad, formato, reglas de contraseña
 * y coincidencia de contraseñas) tiene al menos un caso de prueba.
 */
const usuarioBase = {
  username: 'usuario1',
  email: 'usuario1@fti.cu',
  ci: '01010100001',
  password: 'Abcdef1!',
  confirmPassword: 'Abcdef1!',
  rol: 'editor',
}

describe('schemaLogin', () => {
  it('acepta usuario y contraseña no vacíos', () => {
    expect(schemaLogin.safeParse({ username: 'admin', password: 'x' }).success).toBe(true)
  })

  it('rechaza campos vacíos (rama de error de cada campo)', () => {
    const resultado = schemaLogin.safeParse({ username: '', password: '' })
    expect(resultado.success).toBe(false)
    expect(resultado.error.issues.map((i) => i.message)).toEqual(
      expect.arrayContaining(['El usuario es obligatorio', 'La contraseña es obligatoria'])
    )
  })
})

describe('schemaRegistro', () => {
  it('acepta un registro con todos los datos válidos', () => {
    expect(schemaRegistro.safeParse(usuarioBase).success).toBe(true)
  })

  it('rechaza username vacío o con longitud/formato inválidos', () => {
    // Ramas de superRefine de username: vacío, corto, largo y caracteres.
    expect(schemaRegistro.safeParse({ ...usuarioBase, username: '' }).success).toBe(false)
    expect(schemaRegistro.safeParse({ ...usuarioBase, username: 'abc' }).success).toBe(false)
    expect(
      schemaRegistro.safeParse({ ...usuarioBase, username: 'a'.repeat(151) }).success
    ).toBe(false)
    expect(
      schemaRegistro.safeParse({ ...usuarioBase, username: 'con espacio' }).success
    ).toBe(false)
  })

  it('rechaza email vacío o con formato inválido', () => {
    // Ramas de superRefine de email: vacío y formato inválido.
    expect(schemaRegistro.safeParse({ ...usuarioBase, email: '' }).success).toBe(false)
    expect(
      schemaRegistro.safeParse({ ...usuarioBase, email: 'correo-invalido' }).success
    ).toBe(false)
  })

  it('rechaza CI vacío o que no tiene 11 dígitos', () => {
    // Ramas de superRefine de CI: vacío y formato inválido.
    expect(schemaRegistro.safeParse({ ...usuarioBase, ci: '' }).success).toBe(false)
    expect(schemaRegistro.safeParse({ ...usuarioBase, ci: '12345' }).success).toBe(false)
  })

  it('rechaza contraseña que incumple cada regla de seguridad', () => {
    // Ramas de obtenerErrorPassword: vacía, corta, sin mayúscula,
    // sin número y sin carácter especial.
    expect(schemaRegistro.safeParse({ ...usuarioBase, password: '', confirmPassword: '' }).success).toBe(false)
    expect(
      schemaRegistro.safeParse({ ...usuarioBase, password: 'Ab1!abc', confirmPassword: 'Ab1!abc' }).success
    ).toBe(false)
    expect(
      schemaRegistro.safeParse({ ...usuarioBase, password: 'abcdef1!', confirmPassword: 'abcdef1!' }).success
    ).toBe(false)
    expect(
      schemaRegistro.safeParse({ ...usuarioBase, password: 'Abcdefg!', confirmPassword: 'Abcdefg!' }).success
    ).toBe(false)
    expect(
      schemaRegistro.safeParse({ ...usuarioBase, password: 'Abcdef12', confirmPassword: 'Abcdef12' }).success
    ).toBe(false)
  })

  it('rechaza confirmación vacía o diferente a la contraseña', () => {
    // Rama min(1) de confirmPassword y rama del refine de coincidencia.
    expect(
      schemaRegistro.safeParse({ ...usuarioBase, confirmPassword: '' }).success
    ).toBe(false)
    expect(
      schemaRegistro.safeParse({ ...usuarioBase, confirmPassword: 'Otra123!' }).success
    ).toBe(false)
  })

  it('rechaza rol fuera de admin/editor', () => {
    expect(
      schemaRegistro.safeParse({ ...usuarioBase, rol: 'superadmin' }).success
    ).toBe(false)
  })
})

describe('schemaEditarUsuario', () => {
  it('acepta edición sin contraseña (rama opcional)', () => {
    const { password, confirmPassword, ...sinPassword } = usuarioBase
    expect(schemaEditarUsuario.safeParse(sinPassword).success).toBe(true)
    expect(
      schemaEditarUsuario.safeParse({ ...sinPassword, password: '', confirmPassword: '' }).success
    ).toBe(true)
  })

  it('acepta edición con contraseña válida y coincidente', () => {
    expect(schemaEditarUsuario.safeParse(usuarioBase).success).toBe(true)
  })

  it('rechaza contraseña débil cuando se escribe una nueva', () => {
    // Rama del superRefine de password cuando value no está vacío.
    expect(
      schemaEditarUsuario.safeParse({ ...usuarioBase, password: 'abc', confirmPassword: 'abc' }).success
    ).toBe(false)
  })

  it('rechaza contraseña nueva sin confirmación o con confirmación distinta', () => {
    // Cubre el refine de coincidencia en edición.
    expect(
      schemaEditarUsuario.safeParse({ ...usuarioBase, password: 'Abcdef1!', confirmPassword: '' }).success
    ).toBe(false)
    expect(
      schemaEditarUsuario.safeParse({ ...usuarioBase, password: 'Abcdef1!', confirmPassword: 'Otra123!' }).success
    ).toBe(false)
  })

  it('rechaza CI, usuario, correo o rol vacíos', () => {
    // En edición estos campos sí son obligatorios.
    expect(schemaEditarUsuario.safeParse({ ...usuarioBase, ci: '' }).success).toBe(false)
    expect(schemaEditarUsuario.safeParse({ ...usuarioBase, username: '' }).success).toBe(false)
    expect(schemaEditarUsuario.safeParse({ ...usuarioBase, email: '' }).success).toBe(false)
    expect(schemaEditarUsuario.safeParse({ ...usuarioBase, rol: '' }).success).toBe(false)
  })
})
