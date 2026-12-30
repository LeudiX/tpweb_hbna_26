import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/institucionalService', () => ({
  obtenerCentros: vi.fn(),
  obtenerDepartamentos: vi.fn(),
  obtenerConsejo: vi.fn(),
  obtenerFeu: vi.fn(),
}))

import {
  obtenerCentros,
  obtenerConsejo,
  obtenerDepartamentos,
  obtenerFeu,
} from '../../services/institucionalService'
import CentroPage from './CentroPage'
import DeptPage from './DeptPage'
import ConsejoPage from './ConsejoPage'
import FEUPage from './FEUPage'

/**
 * Pruebas de caja blanca de las páginas públicas institucionales.
 * Se cubren estados de carga, listas con datos, listas vacías, descripciones
 * opcionales y caminos de error silencioso (.catch).
 */
describe('CentroPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('muestra carga y luego los centros', async () => {
    obtenerCentros.mockResolvedValue({
      centros: [
        {
          id: 1,
          nombre: 'Centro IA',
          jefe: 'Ana',
          linea_desarrollo: 'Machine Learning',
          principales_productos: 'Modelos',
        },
      ],
    })
    render(<CentroPage />)
    expect(screen.getByText('Cargando centros...')).toBeInTheDocument()
    expect(await screen.findByText('Centro IA')).toBeInTheDocument()
    expect(screen.getByText(/Ana/)).toBeInTheDocument()
    expect(screen.getByText('Machine Learning')).toBeInTheDocument()
  })

  it('muestra estado vacío cuando no hay centros', async () => {
    obtenerCentros.mockResolvedValue({ centros: [] })
    render(<CentroPage />)
    expect(await screen.findByText('No hay centros registrados.')).toBeInTheDocument()
  })

  it('convierte respuesta arreglo en lista usable y tolera errores', async () => {
    // La página asigna directamente res; con un arreglo plano también funciona.
    obtenerCentros.mockResolvedValue([{ id: 2, nombre: 'Centro Plano', jefe: 'L', linea_desarrollo: 'X', principales_productos: 'Y' }])
    render(<CentroPage />)
    expect(await screen.findByText('Centro Plano')).toBeInTheDocument()

    vi.spyOn(console, 'error').mockImplementation(() => {})
    obtenerCentros.mockRejectedValue(new Error('red'))
    render(<CentroPage />)
    expect(await screen.findAllByText('No hay centros registrados.')).not.toHaveLength(0)
  })
})

describe('DeptPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('muestra departamentos con y sin descripción', async () => {
    obtenerDepartamentos.mockResolvedValue({
      departamentos: [
        { id: 1, nombre: 'Dpto Software', jefe: 'Luis', descripcion: 'Desarrollo' },
        { id: 2, nombre: 'Dpto Redes', jefe: 'Eva' },
      ],
    })
    render(<DeptPage />)
    expect(screen.getByText('Cargando departamentos...')).toBeInTheDocument()
    expect(await screen.findByText('Dpto Software')).toBeInTheDocument()
    expect(screen.getByText('Desarrollo')).toBeInTheDocument()
    expect(
      screen.getByText('Este departamento no tiene una descripción registrada aún.')
    ).toBeInTheDocument()
  })

  it('muestra vacío y maneja error de carga', async () => {
    obtenerDepartamentos.mockResolvedValue({ departamentos: [] })
    const { unmount } = render(<DeptPage />)
    expect(
      await screen.findByText('No hay departamentos registrados.')
    ).toBeInTheDocument()
    unmount()

    vi.spyOn(console, 'error').mockImplementation(() => {})
    obtenerDepartamentos.mockRejectedValue(new Error('red'))
    render(<DeptPage />)
    expect(
      await screen.findByText('No hay departamentos registrados.')
    ).toBeInTheDocument()
  })

  it('acepta respuesta plana en arreglo', async () => {
    obtenerDepartamentos.mockResolvedValue([
      { id: 1, nombre: 'Dpto Plano', jefe: 'Ana', descripcion: 'Desc' },
    ])
    render(<DeptPage />)
    expect(await screen.findByText('Dpto Plano')).toBeInTheDocument()
  })
})

describe('ConsejoPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('muestra miembros reales y nombre por defecto según cargo', async () => {
    obtenerConsejo.mockResolvedValue({
      consejo: [
        { id: 1, nombre: 'Dra. Marta', cargo: 'decAnato' },
        { id: 2, nombre: 'Otro', cargo: 'OTRO' },
      ],
    })
    render(<ConsejoPage />)
    expect(await screen.findByText('Dra. Marta')).toBeInTheDocument()
    // Los tres cargos sin coincidencia muestran el texto por defecto.
    expect(screen.getAllByText('Nombre por actualizar')).toHaveLength(3)
  })

  it('tolera error del servicio sin romper el render', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    obtenerConsejo.mockRejectedValue(new Error('red'))
    render(<ConsejoPage />)
    expect(screen.getByText('Consejo de Dirección')).toBeInTheDocument()
    expect(screen.getAllByText('Nombre por actualizar')).toHaveLength(4)
  })

  it('acepta respuesta plana en arreglo', async () => {
    obtenerConsejo.mockResolvedValue([
      { id: 1, nombre: 'Dr. Plano', cargo: 'DECANATO' },
    ])
    render(<ConsejoPage />)
    expect(await screen.findByText('Dr. Plano')).toBeInTheDocument()
  })
})

describe('FEUPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renderiza miembros FEU', async () => {
    obtenerFeu.mockResolvedValue({
      feu: [{ id: 1, nombre: 'Ana', apellidos: 'Pérez', cargo: 'Presidenta', biografia: 'Bio' }],
    })
    render(<FEUPage />)
    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument()
    expect(screen.getByText('Presidenta')).toBeInTheDocument()
  })

  it('tolera error del servicio', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    obtenerFeu.mockRejectedValue(new Error('red'))
    render(<FEUPage />)
    expect(screen.getByText('Ideas, compromiso y participación para una universidad viva.')).toBeInTheDocument()
  })

  it('acepta respuesta plana en arreglo', async () => {
    obtenerFeu.mockResolvedValue([
      { id: 1, nombre: 'Luis', apellidos: 'Plano', cargo: 'Vocal', biografia: 'Bio' },
    ])
    render(<FEUPage />)
    expect(await screen.findByText('Luis Plano')).toBeInTheDocument()
  })
})
