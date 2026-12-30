import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider, useTheme } from './ThemeContext'

/**
 * Pruebas de caja blanca sobre ThemeContext.
 * Se cubren: lectura inicial desde localStorage (light/dark), escritura por
 * efecto, cambio de tema y uso del contexto por un componente hijo.
 */
function Consumidor() {
  const { theme, toggleTheme } = useTheme()
  return (
    <div>
      <span data-testid="tema">{theme}</span>
      <button onClick={toggleTheme}>Cambiar tema</button>
    </div>
  )
}

describe('ThemeContext', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('usa light por defecto y persiste el tema en localStorage', () => {
    render(
      <ThemeProvider>
        <Consumidor />
      </ThemeProvider>
    )
    // Rama localStorage.getItem vacío -> "light".
    expect(screen.getByTestId('tema')).toHaveTextContent('light')
    expect(localStorage.getItem('dashboard-theme')).toBe('light')
  })

  it('lee el tema guardado en localStorage', () => {
    localStorage.setItem('dashboard-theme', 'dark')
    render(
      <ThemeProvider>
        <Consumidor />
      </ThemeProvider>
    )
    // Rama localStorage con valor "dark".
    expect(screen.getByTestId('tema')).toHaveTextContent('dark')
  })

  it('toggleTheme alterna light -> dark -> light', async () => {
    render(
      <ThemeProvider>
        <Consumidor />
      </ThemeProvider>
    )
    const boton = screen.getByRole('button', { name: 'Cambiar tema' })
    act(() => boton.click())
    expect(screen.getByTestId('tema')).toHaveTextContent('dark')
    expect(localStorage.getItem('dashboard-theme')).toBe('dark')

    act(() => boton.click())
    expect(screen.getByTestId('tema')).toHaveTextContent('light')
  })

  it('useTheme devuelve undefined fuera del proveedor', () => {
    // Rama sin proveedor: useContext retorna el valor por defecto del contexto.
    function Suelto() {
      return <span data-testid="sin-provider">{String(useTheme())}</span>
    }
    render(<Suelto />)
    expect(screen.getByTestId('sin-provider')).toHaveTextContent('undefined')
  })
})
