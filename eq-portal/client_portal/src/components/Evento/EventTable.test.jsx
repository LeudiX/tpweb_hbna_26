import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

// Se simula DataTable para exponer columnas y filas en una tabla simple.
vi.mock('react-data-table-component', () => ({
  default: ({ columns, data }) => (
    <table>
      <tbody>
        {data.map((row) => (
          <tr key={row.title}>
            {columns.map((col) => (
              <td key={col.name}>{col.selector(row)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  ),
}))

import EventTable from './EventTable'

/**
 * Prueba de caja blanca de EventTable.
 * Verifica que las columnas definidas (selector de evento, lugar y fecha)
 * rendericen correctamente los datos recibidos.
 */
describe('EventTable', () => {
  it('renderiza los eventos usando los selectores de cada columna', () => {
    render(
      <EventTable
        eventos={[
          { title: 'Torneo eSports', lugar: 'Arena', fecha: '15 Noviembre' },
          { title: 'Hackathon', lugar: 'Lab 401', fecha: '28 Noviembre' },
        ]}
      />
    )
    expect(screen.getByText('Torneo eSports')).toBeInTheDocument()
    expect(screen.getByText('Arena')).toBeInTheDocument()
    expect(screen.getByText('15 Noviembre')).toBeInTheDocument()
    expect(screen.getByText('Hackathon')).toBeInTheDocument()
  })
})
