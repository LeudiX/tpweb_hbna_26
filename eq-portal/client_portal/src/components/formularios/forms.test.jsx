import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import CentroForm from './CentroForm'
import ConsejoForm from './ConsejoForm'
import DepartamentoForm from './DepartamentoForm'
import EventoForm from './Evento'
import FEUForm from './FeuForm'
import NoticiaForm from './NoticiForm'

/**
 * Pruebas de caja blanca de los formularios de contenido.
 * Se cubre para cada formulario: renderizado de errores de validación Zod,
 * envío válido, modo edición (defaultValues/botón) y reseteo condicional.
 */

describe('CentroForm', () => {
  it('muestra errores de validación al enviar vacío', async () => {
    const onGuardar = vi.fn()
    render(<CentroForm onGuardar={onGuardar} />)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: /Crear Centro/i }))

    expect(await screen.findByText('Mínimo 3 letras')).toBeInTheDocument()
    expect(screen.getByText('El jefe es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('Línea de desarrollo obligatoria')).toBeInTheDocument()
    expect(screen.getByText('Describa los productos')).toBeInTheDocument()
    expect(onGuardar).not.toHaveBeenCalled()
  })

  it('envía datos válidos en creación y edición', async () => {
    const onGuardar = vi.fn()
    const { container, unmount } = render(<CentroForm onGuardar={onGuardar} />)
    const user = userEvent.setup()

    const inputs = container.querySelectorAll('input')
    await user.type(inputs[0], 'Centro Uno')
    await user.type(inputs[1], 'Juan Pérez')
    await user.type(inputs[2], 'Inteligencia Artificial')
    await user.type(container.querySelector('textarea'), 'Productos varios')
    await user.click(screen.getByRole('button', { name: /Crear Centro/i }))

    await waitFor(() => expect(onGuardar).toHaveBeenCalledTimes(1))
    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre: 'Centro Uno',
        jefe: 'Juan Pérez',
        linea_desarrollo: 'Inteligencia Artificial',
        principales_productos: 'Productos varios',
      }),
      expect.anything()
    )

    // Modo edición: valores por defecto y botón Guardar Cambios.
    // Se desmonta para que useForm aplique los nuevos defaultValues al montar.
    unmount()
    render(
      <CentroForm
        onGuardar={onGuardar}
        itemEditando={{
          nombre: 'Centro Editado',
          jefe: 'Ana',
          linea_desarrollo: 'Datos',
          principales_productos: 'BI',
        }}
      />
    )
    expect(screen.getByRole('button', { name: /Guardar Cambios/i })).toBeInTheDocument()
    expect(screen.getByDisplayValue('Centro Editado')).toBeInTheDocument()
  })
})

describe('ConsejoForm', () => {
  it('muestra errores de validación', async () => {
    const { container } = render(<ConsejoForm onGuardar={vi.fn()} />)
    const user = userEvent.setup()
    // Enviamos con nombre/cargo cortos y correo inválido.
    const inputs = container.querySelectorAll('input')
    await user.type(inputs[0], 'ab')
    await user.type(inputs[1], 'cd')
    await user.type(inputs[2], 'correo-malo')
    // Se dispara submit directo para evitar la validación nativa del input email.
    fireEvent.submit(container.querySelector('form'))

    expect(await screen.findByText('Nombre obligatorio')).toBeInTheDocument()
    expect(screen.getByText('Cargo obligatorio')).toBeInTheDocument()
    expect(screen.getByText('Correo inválido')).toBeInTheDocument()
  })

  it('envía datos válidos con archivo y soporta modo edición', async () => {
    const onGuardar = vi.fn()
    const { container, rerender } = render(<ConsejoForm onGuardar={onGuardar} />)
    const user = userEvent.setup()
    const inputs = container.querySelectorAll('input')

    await user.type(inputs[0], 'María López')
    await user.type(inputs[1], 'Decana')
    await user.type(inputs[2], 'maria@fti.cu')
    const archivo = new File(['x'], 'foto.png', { type: 'image/png' })
    await user.upload(inputs[3], archivo)
    await user.click(screen.getByRole('button', { name: /Agregar Miembro/i }))

    await waitFor(() => expect(onGuardar).toHaveBeenCalledTimes(1))
    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre: 'María López',
        cargo: 'Decana',
        correo: 'maria@fti.cu',
      }),
      archivo
    )

    rerender(
      <ConsejoForm
        onGuardar={onGuardar}
        itemEditando={{ nombre: 'Editado', cargo: 'Cargo', correo: 'e@fti.cu' }}
      />
    )
    expect(screen.getByRole('button', { name: /Guardar Cambios/i })).toBeInTheDocument()
  })
})

describe('DepartamentoForm', () => {
  it('valida campos obligatorios', async () => {
    const onGuardar = vi.fn()
    render(<DepartamentoForm onGuardar={onGuardar} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Crear Departamento/i }))

    expect(await screen.findByText('Mínimo 3 letras')).toBeInTheDocument()
    expect(screen.getByText('El nombre del jefe es obligatorio')).toBeInTheDocument()
    expect(onGuardar).not.toHaveBeenCalled()
  })

  it('envía datos válidos (descripción opcional) y modo edición', async () => {
    const onGuardar = vi.fn()
    const { container, unmount } = render(<DepartamentoForm onGuardar={onGuardar} />)
    const user = userEvent.setup()
    const inputs = container.querySelectorAll('input')

    await user.type(inputs[0], 'Departamento X')
    await user.type(inputs[1], 'Jefe Y')
    await user.click(screen.getByRole('button', { name: /Crear Departamento/i }))
    await waitFor(() => expect(onGuardar).toHaveBeenCalledTimes(1))
    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({ nombre: 'Departamento X', jefe: 'Jefe Y' }),
      expect.anything()
    )

    unmount()
    render(
      <DepartamentoForm
        onGuardar={onGuardar}
        itemEditando={{ nombre: 'Editado', jefe: 'Jefe', descripcion: 'Desc' }}
      />
    )
    expect(screen.getByRole('button', { name: /Guardar Cambios/i })).toBeInTheDocument()
    expect(screen.getByDisplayValue('Desc')).toBeInTheDocument()
  })
})

describe('EventoForm', () => {
  it('muestra errores de validación del esquema de evento', async () => {
    render(<EventoForm onGuardar={vi.fn()} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Crear Evento/i }))

    expect(await screen.findByText(/al menos 5 caracteres/i)).toBeInTheDocument()
    expect(screen.getByText('La fecha del evento es obligatoria')).toBeInTheDocument()
    expect(screen.getByText('El lugar es obligatorio')).toBeInTheDocument()
    expect(screen.getByText(/al menos 10 caracteres/i)).toBeInTheDocument()
  })

  it('envía evento válido y resetea si onGuardar devuelve true', async () => {
    const onGuardar = vi.fn().mockResolvedValue(true)
    const { container } = render(<EventoForm onGuardar={onGuardar} />)
    const user = userEvent.setup()

    await user.type(container.querySelector('input[type="text"]'), 'Torneo de robótica')
    await user.type(container.querySelector('input[type="date"]'), '2026-05-20')
    const textInputs = container.querySelectorAll('input[type="text"]')
    await user.type(textInputs[1], 'Aula Magna')
    await user.type(container.querySelector('textarea'), 'Objetivo detallado del evento')
    await user.click(screen.getByRole('button', { name: /Crear Evento/i }))

    await waitFor(() => expect(onGuardar).toHaveBeenCalledTimes(1))
    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({
        titulo: 'Torneo de robótica',
        fecha_evento: '2026-05-20',
        lugar: 'Aula Magna',
        objetivo: 'Objetivo detallado del evento',
      })
    )
    await waitFor(() =>
      expect(container.querySelector('input[type="text"]')).toHaveValue('')
    )
  })

  it('no resetea cuando onGuardar devuelve false', async () => {
    // Rama falsa de if (exito).
    const onGuardar = vi.fn().mockResolvedValue(false)
    const { container } = render(<EventoForm onGuardar={onGuardar} />)
    const user = userEvent.setup()
    await user.type(container.querySelector('input[type="text"]'), 'Evento sin éxito')
    await user.type(container.querySelector('input[type="date"]'), '2026-06-01')
    await user.type(container.querySelectorAll('input[type="text"]')[1], 'Lugar')
    await user.type(container.querySelector('textarea'), 'Objetivo suficientemente largo')
    await user.click(screen.getByRole('button', { name: /Crear Evento/i }))

    await waitFor(() => expect(onGuardar).toHaveBeenCalled())
    expect(container.querySelector('input[type="text"]')).toHaveValue('Evento sin éxito')
  })
})

describe('FEUForm', () => {
  it('valida reglas numéricas y de texto', async () => {
    const onGuardar = vi.fn()
    const { container } = render(<FEUForm onGuardar={onGuardar} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Agregar Miembro FEU/i }))
    expect(await screen.findByText('Nombre obligatorio')).toBeInTheDocument()
    expect(screen.getByText('Apellidos obligatorios')).toBeInTheDocument()
    expect(screen.getByText('Cargo obligatorio')).toBeInTheDocument()
    expect(screen.getByText('La biografía es obligatoria')).toBeInTheDocument()

    // Año distinto de 4 y edad fuera de rango.
    await user.type(container.querySelectorAll('input[type="number"]')[0], '3')
    await user.type(container.querySelectorAll('input[type="number"]')[1], '40')
    await user.click(screen.getByRole('button', { name: /Agregar Miembro FEU/i }))
    expect(await screen.findByText('El año escolar debe ser 4')).toBeInTheDocument()
    expect(screen.getByText('La edad debe estar entre 0 y 30')).toBeInTheDocument()
  })

  it('valida valores no numéricos y envía datos válidos', async () => {
    const onGuardar = vi.fn()
    const { container } = render(<FEUForm onGuardar={onGuardar} />)
    const user = userEvent.setup()
    const inputs = container.querySelectorAll('input')

    await user.type(inputs[0], 'Pedro')
    await user.type(inputs[1], 'Gómez')
    // type=number ignora texto no numérico en jsdom; forzamos valores con fireEvent.
    fireEvent.change(inputs[2], { target: { value: 'abc' } })
    fireEvent.change(inputs[3], { target: { value: 'abc' } })
    await user.type(inputs[4], 'Secretario')
    await user.type(container.querySelector('textarea'), 'Biografía completa del miembro')
    await user.click(screen.getByRole('button', { name: /Agregar Miembro FEU/i }))
    expect(await screen.findAllByText('Debe ser un número')).toHaveLength(2)

    fireEvent.change(inputs[2], { target: { value: '4' } })
    fireEvent.change(inputs[3], { target: { value: '22' } })
    await user.click(screen.getByRole('button', { name: /Agregar Miembro FEU/i }))
    await waitFor(() => expect(onGuardar).toHaveBeenCalledTimes(1))
    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre: 'Pedro',
        apellidos: 'Gómez',
        ano_escolar: '4',
        edad: '22',
        cargo: 'Secretario',
        biografia: 'Biografía completa del miembro',
      }),
      expect.anything()
    )
  })

  it('muestra botón Guardar Cambios en modo edición', () => {
    render(
      <FEUForm
        onGuardar={vi.fn()}
        itemEditando={{
          nombre: 'Ana',
          apellidos: 'Pérez',
          ano_escolar: '4',
          edad: '21',
          cargo: 'Cargo',
          biografia: 'Biografía de prueba',
        }}
      />
    )
    expect(screen.getByRole('button', { name: /Guardar Cambios/i })).toBeInTheDocument()
  })
})

describe('NoticiaForm', () => {
  it('muestra errores de validación', async () => {
    render(<NoticiaForm onGuardar={vi.fn()} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Publicar Noticia/i }))
    expect(await screen.findByText(/al menos 5 caracteres/i)).toBeInTheDocument()
    expect(screen.getByText(/al menos 20 caracteres/i)).toBeInTheDocument()
    expect(screen.getByText('La fecha es obligatoria')).toBeInTheDocument()
  })

  it('envía noticia con imagen y resetea si tiene éxito', async () => {
    const onGuardar = vi.fn().mockResolvedValue(true)
    const { container } = render(<NoticiaForm onGuardar={onGuardar} />)
    const user = userEvent.setup()

    await user.type(container.querySelector('input[type="text"]'), 'Nueva noticia FTI')
    await user.type(container.querySelector('input[type="date"]'), '2026-03-10')
    const archivo = new File(['x'], 'portada.png', { type: 'image/png' })
    await user.upload(container.querySelector('input[type="file"]'), archivo)
    await user.type(container.querySelector('textarea'), 'Contenido extenso de la noticia para validar.')
    await user.click(screen.getByRole('button', { name: /Publicar Noticia/i }))

    await waitFor(() => expect(onGuardar).toHaveBeenCalledTimes(1))
    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({
        titulo: 'Nueva noticia FTI',
        fecha: '2026-03-10',
        contenido: 'Contenido extenso de la noticia para validar.',
      }),
      archivo
    )
    await waitFor(() =>
      expect(container.querySelector('input[type="text"]')).toHaveValue('')
    )
  })

  it('carga datos en modo edición y no resetea si falla el guardado', async () => {
    const onGuardar = vi.fn().mockResolvedValue(false)
    const { container } = render(
      <NoticiaForm
        onGuardar={onGuardar}
        itemEditando={{
          titulo: 'Noticia existente',
          contenido: 'Contenido de la noticia existente para editar.',
          fecha: '2026-04-01',
        }}
      />
    )
    const user = userEvent.setup()
    expect(container.querySelector('input[type="text"]')).toHaveValue('Noticia existente')
    await user.click(screen.getByRole('button', { name: /Publicar Noticia/i }))
    await waitFor(() => expect(onGuardar).toHaveBeenCalled())
    expect(container.querySelector('input[type="text"]')).toHaveValue('Noticia existente')
  })
})
