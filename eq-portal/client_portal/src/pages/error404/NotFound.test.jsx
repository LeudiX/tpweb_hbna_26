import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import NotFound from './NotFound'

/**
 * Prueba de caja blanca de la página 404.
 * Verifica el contenido principal y el enlace de regreso al inicio.
 */
describe('NotFound', () => {
  it('renderiza el mensaje 404 y el enlace al inicio', () => {
    render(
      <MemoryRouter>
        <NotFound />
      </MemoryRouter>
    )
    expect(screen.getByText('404')).toBeInTheDocument()
    expect(screen.getByText('Página no encontrada')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute(
      'href',
      '/'
    )
  })
})
