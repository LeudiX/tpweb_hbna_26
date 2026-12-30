import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

// Se simplifican los gráficos y la tabla de datos para pruebas en jsdom.
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }) => <div data-testid="responsive">{children}</div>,
  AreaChart: ({ children }) => <div data-testid="area-chart">{children}</div>,
  Area: () => <div data-testid="area" />,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  PieChart: ({ children }) => <div data-testid="pie-chart">{children}</div>,
  Pie: ({ children }) => <div data-testid="pie">{children}</div>,
  Cell: () => <div data-testid="cell" />,
  Legend: () => null,
}))
vi.mock('./Evento/EventTable', () => ({
  default: () => <div data-testid="event-table-stub" />,
}))

import KpiCard from './cards/KpiCards'
import Event from './Evento/Event'
import EventCard from './Evento/EventCard'
import UpcomingEventsCard from './Evento/UpcomignEvents'
import Esfera from './Extensión/Esfera'
import Extension from './Extensión/Extension'
import Premio from './Extensión/Premio'
import NoticiaCard from './Noticia/NoticiaCard'
import SocialIcon from './Icons/SocialIcons'
import InstitutionalHero from './institucional/InstitutionalHero'
import InstitutionalIntro from './institucional/InstitucionalIntro'
import Logo from './logo/Logo'
import ScrollApple from './ScrollApple/ScrollApple'
import AreaChartCard from './graphic/AreaChartCard'
import PieChartCard from './graphic/PieChartCard'
import ThemeToggle from './buttons/ThemeButton'
import { ThemeProvider } from '../context/ThemeContext'
import Footer from './Footer/Footer'
import FooterBrand from './Footer/FooterBrand'
import FooterColumn from './Footer/FooterColumn'
import { faGithub } from '@fortawesome/free-brands-svg-icons'

/**
 * Pruebas de caja blanca de componentes presentacionales reutilizables.
 * Se recorren ramas opcionales (badges, tendencias, íconos, direcciones de
 * animación, estados vacíos, etc.) sin depender de servicios externos.
 */

describe('KpiCard', () => {
  it('muestra título, valor y tendencia positiva por defecto', () => {
    render(<KpiCard title="Noticias" value={10} icon={faGithub} trendText="+5" />)
    expect(screen.getByText('Noticias')).toBeInTheDocument()
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getByText(/↗/)).toBeInTheDocument()
    expect(screen.getByText(/\+5/)).toBeInTheDocument()
  })

  it('muestra tendencia neutral sin flecha y omite tendencia si no se envía', () => {
    // Ramas trendType !== "positive" y trendText falsy.
    const { rerender } = render(
      <KpiCard title="Eventos" value={2} icon={faGithub} trendText="Estable" trendType="neutral" />
    )
    expect(screen.getByText('Estable')).toBeInTheDocument()
    expect(screen.queryByText(/↗/)).toBeNull()

    rerender(<KpiCard title="Eventos" value={2} icon={faGithub} />)
    expect(screen.queryByText('Estable')).toBeNull()
  })
})

describe('Event y EventCard', () => {
  it('Event renderiza título, lugar y fecha', () => {
    render(<Event evento={{ title: 'Feria', lugar: 'Patio', fecha: '10 mayo' }} />)
    expect(screen.getByText('Feria')).toBeInTheDocument()
    expect(screen.getByText(/Patio/)).toBeInTheDocument()
    expect(screen.getByText(/10 mayo/)).toBeInTheDocument()
  })

  it('EventCard formatea fecha válida y maneja fecha ausente', () => {
    // Rama fecha válida: enero -> ENE.
    const { rerender } = render(
      <EventCard evento={{ titulo: 'Charla', lugar: 'Aula', fecha_evento: '2026-01-05T12:00:00' }} />
    )
    expect(screen.getByText('05')).toBeInTheDocument()
    expect(screen.getByText('ENE')).toBeInTheDocument()
    expect(screen.getByText('Charla')).toBeInTheDocument()

    // Rama fecha vacía: "--" y "---".
    rerender(<EventCard evento={{ titulo: 'Sin fecha', lugar: 'Aula' }} />)
    expect(screen.getByText('--')).toBeInTheDocument()
    expect(screen.getByText('---')).toBeInTheDocument()
  })

  it('UpcomingEventsCard muestra estado vacío o lista de eventos', () => {
    const { rerender } = render(<UpcomingEventsCard eventos={[]} />)
    expect(screen.getByText('No hay eventos próximos programados.')).toBeInTheDocument()

    rerender(<UpcomingEventsCard eventos={undefined} />)
    expect(screen.getByText('No hay eventos próximos programados.')).toBeInTheDocument()

    rerender(
      <UpcomingEventsCard
        eventos={[{ id: 1, titulo: 'Evento 1', lugar: 'L', fecha_evento: '2026-02-02' }]}
      />
    )
    expect(screen.getByText('Evento 1')).toBeInTheDocument()
  })
})

describe('Extensión', () => {
  it('Esfera marca el eje activo y notifica selección', () => {
    const alSeleccionar = vi.fn()
    render(<Esfera ejeActual="esports" alSeleccionar={alSeleccionar} />)
    const activo = screen.getByRole('button', { name: 'eSports' })
    expect(activo).toHaveClass('activo')
    fireEvent.click(screen.getByRole('button', { name: 'Extensión' }))
    expect(alSeleccionar).toHaveBeenCalledWith('extension')
  })

  it('Premio muestra badge e info opcionales solo si existen', () => {
    const { rerender } = render(
      <Premio
        imagen="img.jpg"
        altImagen="Alt"
        textoBadge="Campeón"
        titulo="Título"
        descripcion="Desc"
        infoEsports="Info deportiva"
      />
    )
    expect(screen.getByText('Campeón')).toBeInTheDocument()
    expect(screen.getByText('Info deportiva')).toBeInTheDocument()
    expect(screen.getByAltText('Alt')).toBeInTheDocument()

    // Ramas falsas de textoBadge e infoEsports.
    rerender(
      <Premio imagen="img.jpg" altImagen="Alt2" titulo="T2" descripcion="D2" />
    )
    expect(screen.queryByText('Campeón')).toBeNull()
    expect(screen.queryByText('Info deportiva')).toBeNull()
  })

  it('Extension renderiza secciones y actualiza el filtro seleccionado', async () => {
    render(<Extension />)
    expect(screen.getByText('Vida Estudiantil y Extensión')).toBeInTheDocument()
    expect(screen.getByTestId('event-table-stub')).toBeInTheDocument()
    expect(screen.getByText('todos')).toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Game Jams' }))
    expect(screen.getByText('hackathon')).toBeInTheDocument()
  })
})

describe('NoticiaCard', () => {
  it('renderiza noticia normal y destacada', () => {
    const noticia = {
      id: 1,
      titulo: 'Título noticia',
      contenido: 'Resumen',
      fecha: '2026-10-24',
      imagen: '/img.jpg',
      enlace: '/noticias/1',
    }
    const { container, rerender } = render(
      <MemoryRouter>
        <NoticiaCard noticia={noticia} />
      </MemoryRouter>
    )
    expect(screen.getByText('Título noticia')).toBeInTheDocument()
    expect(screen.getByText('Resumen')).toBeInTheDocument()
    expect(screen.getByAltText('Imagen de: Título noticia')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Continuar leyendo/i })).toHaveAttribute(
      'href',
      '/noticias/1'
    )
    expect(container.querySelector('.noticia-card-destacada')).toBeNull()

    rerender(
      <MemoryRouter>
        <NoticiaCard noticia={noticia} destacada />
      </MemoryRouter>
    )
    expect(container.querySelector('.noticia-card-destacada')).not.toBeNull()
  })
})

describe('SocialIcon, Logo e institucionales', () => {
  it('SocialIcon no renderiza si falta icono y renderiza enlace si existe', () => {
    const { container, rerender } = render(<SocialIcon nombre="X" url="https://x.com" />)
    expect(container.firstChild).toBeNull()

    rerender(
      <SocialIcon nombre="GitHub" url="https://github.com/fti-uci" icono={faGithub} />
    )
    const link = screen.getByRole('link', { name: 'GitHub' })
    expect(link).toHaveAttribute('href', 'https://github.com/fti-uci')
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('Logo aplica tamaño y clase', () => {
    render(<Logo size={50} className="extra" />)
    const img = screen.getByAltText('Logo FTI Caimanes')
    expect(img).toHaveStyle({ width: '50px', height: '50px' })
    expect(img).toHaveClass('logo-img', 'extra')
  })

  it('InstitutionalHero e InstitutionalIntro manejan textos opcionales', () => {
    const { rerender } = render(
      <InstitutionalHero eyebrow="Eyebrow" title="Título" subtitle="Sub" />
    )
    expect(screen.getByText('Eyebrow')).toBeInTheDocument()
    expect(screen.getByText('Sub')).toBeInTheDocument()

    rerender(<InstitutionalHero title="Solo título" />)
    expect(screen.getByText('Solo título')).toBeInTheDocument()
    expect(screen.queryByText('Eyebrow')).toBeNull()

    const { rerender: rerenderIntro } = render(
      <InstitutionalIntro eyebrow="Intro" title="T" description="D" />
    )
    expect(screen.getByText('Intro')).toBeInTheDocument()
    rerenderIntro(<InstitutionalIntro title="T2" description="D2" />)
    expect(screen.queryByText('Intro')).toBeNull()
  })
})

describe('ScrollApple', () => {
  it('agrega is-visible cuando el elemento intersecta y soporta direcciones', () => {
    let callback
    const observe = vi.fn()
    const unobserve = vi.fn()
    class MockIntersectionObserver {
      constructor(cb) {
        callback = cb
      }
      observe(el) {
        observe(el)
      }
      unobserve(el) {
        unobserve(el)
      }
    }
    const original = globalThis.IntersectionObserver
    globalThis.IntersectionObserver = MockIntersectionObserver

    const { container, rerender } = render(
      <ScrollApple direction="left" delay={150}>
        <span>Contenido</span>
      </ScrollApple>
    )
    const div = container.querySelector('.scroll-reveal')
    expect(div).toHaveClass('reveal-left')
    expect(div).toHaveStyle({ transitionDelay: '150ms' })
    expect(observe).toHaveBeenCalledWith(div)
    expect(div).not.toHaveClass('is-visible')

    act(() => {
      callback([{ isIntersecting: true, target: div }])
    })
    expect(div).toHaveClass('is-visible')
    expect(unobserve).toHaveBeenCalledWith(div)

    // Resto de direcciones y rama por defecto.
    rerender(
      <ScrollApple direction="right">
        <span>R</span>
      </ScrollApple>
    )
    expect(container.querySelector('.scroll-reveal')).toHaveClass('reveal-right')
    rerender(
      <ScrollApple direction="fade">
        <span>F</span>
      </ScrollApple>
    )
    expect(container.querySelector('.scroll-reveal')).toHaveClass('reveal-fade')

    globalThis.IntersectionObserver = original
  })
})

describe('Gráficos', () => {
  it('AreaChartCard muestra título, subtítulo y badge opcional', () => {
    const data = [{ mes: 'Ene', total: 3 }]
    const { rerender } = render(
      <AreaChartCard
        title="Publicaciones"
        subtitle="Sub"
        badgeText="Jun — Nov"
        data={data}
        dataKeyX="mes"
        dataKeyY="total"
      />
    )
    expect(screen.getByText('Publicaciones')).toBeInTheDocument()
    expect(screen.getByText('Jun — Nov')).toBeInTheDocument()
    expect(screen.getByTestId('area')).toBeInTheDocument()

    rerender(
      <AreaChartCard title="Sin badge" subtitle="S" data={data} dataKeyX="mes" dataKeyY="total" />
    )
    expect(screen.queryByText('Jun — Nov')).toBeNull()
  })

  it('PieChartCard renderiza una celda por elemento', () => {
    render(
      <PieChartCard
        title="Distribución"
        subtitle="Roles"
        data={[
          { name: 'Admin', value: 1 },
          { name: 'Editor', value: 2 },
        ]}
        colors={['#111', '#222']}
      />
    )
    expect(screen.getByText('Distribución')).toBeInTheDocument()
    expect(screen.getAllByTestId('cell')).toHaveLength(2)
  })
})

describe('Footer y tema', () => {
  beforeEach(() => {
    localStorage.clear()
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('ThemeToggle cambia el tema mediante ThemeProvider', () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    )
    expect(localStorage.getItem('dashboard-theme')).toBe('light')
    fireEvent.click(screen.getByRole('button'))
    expect(localStorage.getItem('dashboard-theme')).toBe('dark')
  })

  it('FooterColumn renderiza enlaces y texto plano', () => {
    render(
      <FooterColumn
        titulo="Contacto"
        items={[{ texto: 'Correo', url: 'mailto:a@b.cu' }, { texto: 'Dirección' }]}
      />
    )
    expect(screen.getByRole('link', { name: 'Correo' })).toHaveAttribute(
      'href',
      'mailto:a@b.cu'
    )
    expect(screen.getByText('Dirección')).toBeInTheDocument()
  })

  it('FooterBrand muestra enlaces de redes sociales', () => {
    render(
      <MemoryRouter>
        <FooterBrand />
      </MemoryRouter>
    )
    expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/fti-uci'
    )
    expect(screen.getByText(/FTI Caimanes · UCI/)).toBeInTheDocument()
  })

  it('Footer muestra columnas y abre/cierra el buzón de sugerencias', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    )
    expect(screen.getByText('Quiénes somos')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Departamentos' })).toBeInTheDocument()
    expect(screen.getByText(/Volver arriba/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Buzón de sugerencias' }))
    expect(screen.getByText('Buzón de Sugerencias')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByText('Buzón de Sugerencias')).toBeNull()
  })
})
