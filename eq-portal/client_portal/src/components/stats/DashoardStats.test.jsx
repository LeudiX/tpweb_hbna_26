import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const authState = vi.hoisted(() => ({ user: { username: 'ana', rol: 'admin' } }))

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ user: authState.user }),
}))
vi.mock('../../services/statsService', () => ({
  obtenerEstadisticas: vi.fn(),
}))
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }) => <div>{children}</div>,
  AreaChart: ({ children }) => <div>{children}</div>,
  Area: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  PieChart: ({ children }) => <div>{children}</div>,
  Pie: ({ children }) => <div>{children}</div>,
  Cell: () => null,
  Legend: () => null,
}))

import { obtenerEstadisticas } from '../../services/statsService'
import StatsDashboard from './DashoardStats'

const datosMock = {
  kpis: {
    total_noticias: 12,
    total_eventos: 3,
    total_usuarios: 8,
  },
  noticias_por_mes: [{ mes: 'Ene', total: 2 }],
  usuarios_pastel: [{ name: 'Admin', value: 2 }],
  proximos_eventos: [{ id: 1, titulo: 'Evento', lugar: 'Aula', fecha_evento: '2026-01-01' }],
}

/**
 * Pruebas de caja blanca del panel de estadísticas.
 * Se cubren los estados de carga, éxito con/sin usuario y error.
 */
describe('StatsDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authState.user = { username: 'ana', rol: 'admin' }
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('muestra el estado de carga antes de resolver la petición', () => {
    obtenerEstadisticas.mockReturnValue(new Promise(() => {}))
    render(<StatsDashboard />)
    expect(screen.getByText('Cargando estadísticas...')).toBeInTheDocument()
  })

  it('renderiza KPIs, gráficos, eventos y nombre de usuario', async () => {
    obtenerEstadisticas.mockResolvedValue(datosMock)
    render(<StatsDashboard />)

    expect(await screen.findByText(/Bienvenido,/)).toBeInTheDocument()
    expect(screen.getByText('ana')).toBeInTheDocument()
    expect(screen.getByText('Total de noticias')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText('Eventos próximos')).toBeInTheDocument()
    expect(screen.getByText('Publicaciones mensuales')).toBeInTheDocument()
    expect(screen.getByText('Distribución de Usuarios')).toBeInTheDocument()
    expect(screen.getByText('Evento')).toBeInTheDocument()
  })

  it('usa "Usuario" cuando no hay usuario logueado', async () => {
    authState.user = null
    obtenerEstadisticas.mockResolvedValue(datosMock)
    render(<StatsDashboard />)
    expect(await screen.findByText('Usuario')).toBeInTheDocument()
  })

  it('muestra error si la petición falla', async () => {
    obtenerEstadisticas.mockRejectedValue(new Error('red'))
    render(<StatsDashboard />)
    expect(
      await screen.findByText('No se pudieron cargar los datos.')
    ).toBeInTheDocument()
  })
})
