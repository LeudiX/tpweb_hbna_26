import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import CentroTable from './centro/CentroTable'
import ConsejoTable from './consejo/ConsejoTable'
import DepartamentoTable from './departamento/DepartamentoTable'
import FEUTable from './feu/FeuTable'
import EventoTable from './tablaEventos/EventoTable'
import NoticiaTable from './tablasNoticias/NoticiaTable'
import UsuariosTable from './tablaUsuarios/tablaUsuario'

/**
 * Pruebas de caja blanca de las tablas del dashboard.
 * Se cubren estados de carga, lista vacía, render de filas, búsqueda,
 * selección individual/todos, y acciones editar/eliminar.
 */

const seleccionBase = {
  selectedIds: [],
  setSelectedIds: vi.fn(),
}

describe('CentroTable', () => {
  it('muestra carga y estado vacío', () => {
    const { rerender } = render(
      <CentroTable datos={[]} cargando onEditar={vi.fn()} onEliminar={vi.fn()} {...seleccionBase} />
    )
    expect(screen.getByText('Cargando...')).toBeInTheDocument()
    rerender(
      <CentroTable datos={[]} cargando={false} onEditar={vi.fn()} onEliminar={vi.fn()} {...seleccionBase} />
    )
    expect(screen.getByText('No hay centros.')).toBeInTheDocument()
  })

  it('renderiza filas, selecciona y ejecuta acciones', () => {
    const onEditar = vi.fn()
    const onEliminar = vi.fn()
    const setSelectedIds = vi.fn()
    const datos = [
      { id: 1, nombre: 'Centro A', jefe: 'J1', linea_desarrollo: 'L1' },
      { id: 2, nombre: 'Centro B', jefe: 'J2', linea_desarrollo: 'L2' },
    ]
    const { rerender } = render(
      <CentroTable
        datos={datos}
        onEditar={onEditar}
        onEliminar={onEliminar}
        selectedIds={[]}
        setSelectedIds={setSelectedIds}
      />
    )
    expect(screen.getByText('Centro A')).toBeInTheDocument()

    const checkboxes = screen.getAllByRole('checkbox')
    // Seleccionar todos: recibe todos los ids.
    fireEvent.click(checkboxes[0])
    expect(setSelectedIds).toHaveBeenCalledWith([1, 2])
    // Deseleccionar todos requiere que la prop refleje la selección previa.
    rerender(
      <CentroTable
        datos={datos}
        onEditar={onEditar}
        onEliminar={onEliminar}
        selectedIds={[1, 2]}
        setSelectedIds={setSelectedIds}
      />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    expect(setSelectedIds).toHaveBeenCalledWith([])
    // Seleccionar fila individual.
    rerender(
      <CentroTable
        datos={datos}
        onEditar={onEditar}
        onEliminar={onEliminar}
        selectedIds={[]}
        setSelectedIds={setSelectedIds}
      />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([1])

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0])
    expect(onEditar).toHaveBeenCalledWith(datos[0])
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])
    expect(onEliminar).toHaveBeenCalledWith(1)

    // Fila ya seleccionada: se quita de la lista.
    rerender(
      <CentroTable
        datos={datos}
        onEditar={onEditar}
        onEliminar={onEliminar}
        selectedIds={[1]}
        setSelectedIds={setSelectedIds}
      />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([])
  })
})

describe('ConsejoTable', () => {
  it('cubre carga, vacío, filas, selección y acciones', () => {
    const onEditar = vi.fn()
    const onEliminar = vi.fn()
    const setSelectedIds = vi.fn()
    const datos = [
      { id: 1, nombre: 'Ana', cargo: 'Decana', foto: '/a.jpg' },
      { id: 2, nombre: 'Luis', cargo: 'Vicedecano', foto: '/b.jpg' },
    ]
    const { rerender } = render(
      <ConsejoTable datos={[]} cargando onEditar={onEditar} onEliminar={onEliminar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('Cargando...')).toBeInTheDocument()
    rerender(
      <ConsejoTable datos={[]} cargando={false} onEditar={onEditar} onEliminar={onEliminar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('No hay miembros del consejo.')).toBeInTheDocument()

    // Todos seleccionados -> checkbox header marcado y habilitado.
    rerender(
      <ConsejoTable datos={datos} onEditar={onEditar} onEliminar={onEliminar} selectedIds={[1, 2]} setSelectedIds={setSelectedIds} />
    )
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[0]).toBeChecked()
    fireEvent.click(checkboxes[0])
    expect(setSelectedIds).toHaveBeenCalledWith([])
    rerender(
      <ConsejoTable datos={datos} onEditar={onEditar} onEliminar={onEliminar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    expect(setSelectedIds).toHaveBeenCalledWith([1, 2])
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([1])
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0])
    expect(onEditar).toHaveBeenCalledWith(datos[0])
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])
    expect(onEliminar).toHaveBeenCalledWith(1)
    rerender(
      <ConsejoTable datos={datos} onEditar={onEditar} onEliminar={onEliminar} selectedIds={[1]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([])
  })
})

describe('DepartamentoTable', () => {
  it('cubre carga, vacío, filas, selección y acciones', () => {
    const onEditar = vi.fn()
    const onEliminar = vi.fn()
    const setSelectedIds = vi.fn()
    const datos = [
      { id: 1, nombre: 'Dpto A', jefe: 'Jefe A' },
      { id: 2, nombre: 'Dpto B', jefe: 'Jefe B' },
    ]
    const { rerender } = render(
      <DepartamentoTable datos={[]} cargando onEditar={onEditar} onEliminar={onEliminar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('Cargando...')).toBeInTheDocument()
    rerender(
      <DepartamentoTable datos={[]} cargando={false} onEditar={onEditar} onEliminar={onEliminar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('No hay departamentos.')).toBeInTheDocument()

    rerender(
      <DepartamentoTable datos={datos} onEditar={onEditar} onEliminar={onEliminar} selectedIds={[1, 2]} setSelectedIds={setSelectedIds} />
    )
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[0]).toBeChecked()
    fireEvent.click(checkboxes[0])
    expect(setSelectedIds).toHaveBeenCalledWith([])
    rerender(
      <DepartamentoTable datos={datos} onEditar={onEditar} onEliminar={onEliminar} selectedIds={[1]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([])
    rerender(
      <DepartamentoTable datos={datos} onEditar={onEditar} onEliminar={onEliminar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    expect(setSelectedIds).toHaveBeenCalledWith([1, 2])
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([1])
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0])
    expect(onEditar).toHaveBeenCalledWith(datos[0])
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])
    expect(onEliminar).toHaveBeenCalledWith(1)
  })
})

describe('FEUTable', () => {
  it('cubre carga, vacío, filas, selección y acciones', () => {
    const onEditar = vi.fn()
    const onEliminar = vi.fn()
    const setSelectedIds = vi.fn()
    const datos = [
      { id: 1, nombre: 'Ana', apellidos: 'Pérez', cargo: 'Presidenta', edad: 21, ano_escolar: 4 },
      { id: 2, nombre: 'Luis', apellidos: 'Díaz', cargo: 'Vocal', edad: 20, ano_escolar: 4 },
    ]
    const { rerender } = render(
      <FEUTable datos={[]} cargando onEditar={onEditar} onEliminar={onEliminar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('Cargando...')).toBeInTheDocument()
    rerender(
      <FEUTable datos={[]} cargando={false} onEditar={onEditar} onEliminar={onEliminar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('No hay miembros FEU.')).toBeInTheDocument()

    rerender(
      <FEUTable datos={datos} onEditar={onEditar} onEliminar={onEliminar} selectedIds={[1, 2]} setSelectedIds={setSelectedIds} />
    )
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[0]).toBeChecked()
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument()
    fireEvent.click(checkboxes[0])
    expect(setSelectedIds).toHaveBeenCalledWith([])
    rerender(
      <FEUTable datos={datos} onEditar={onEditar} onEliminar={onEliminar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    expect(setSelectedIds).toHaveBeenCalledWith([1, 2])
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([1])
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0])
    expect(onEditar).toHaveBeenCalledWith(datos[0])
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])
    expect(onEliminar).toHaveBeenCalledWith(1)
    rerender(
      <FEUTable datos={datos} onEditar={onEditar} onEliminar={onEliminar} selectedIds={[1]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([])
  })
})

describe('EventoTable', () => {
  it('filtra por búsqueda, selecciona y ejecuta acciones', async () => {
    const onEditar = vi.fn()
    const onEliminar = vi.fn()
    const setSelectedIds = vi.fn()
    const eventos = [
      { id: 1, titulo: 'Torneo eSports', lugar: 'Arena', fecha_evento: '2026-01-10', objetivo: 'Competir' },
      { id: 2, titulo: 'Hackathon', lugar: 'Lab 401', fecha_evento: '2026-02-20', objetivo: 'Crear' },
    ]
    const { rerender } = render(
      <EventoTable eventos={eventos} cargando onEliminar={onEliminar} onEditar={onEditar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('Cargando...')).toBeInTheDocument()
    rerender(
      <EventoTable eventos={eventos} cargando={false} onEliminar={onEliminar} onEditar={onEditar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('Mostrando 2 registros')).toBeInTheDocument()

    const user = userEvent.setup()
    await user.type(screen.getByPlaceholderText(/Buscar por título/i), 'Hackathon')
    expect(screen.getByText('Mostrando 1 registros')).toBeInTheDocument()
    expect(screen.queryByText('Torneo eSports')).toBeNull()

    // Seleccionar todos (solo el filtrado) y deseleccionar.
    const headerCheckbox = screen.getAllByRole('checkbox')[0]
    fireEvent.click(headerCheckbox)
    expect(setSelectedIds).toHaveBeenCalledWith([2])
    rerender(
      <EventoTable eventos={eventos} cargando={false} onEliminar={onEliminar} onEditar={onEditar} selectedIds={[2]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    expect(setSelectedIds).toHaveBeenCalledWith([])
    rerender(
      <EventoTable eventos={eventos} cargando={false} onEliminar={onEliminar} onEditar={onEditar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([2])
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }))
    expect(onEditar).toHaveBeenCalledWith(eventos[1])
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(onEliminar).toHaveBeenCalledWith(2)

    // Sin coincidencias: estado vacío y checkbox deshabilitado.
    await user.clear(screen.getByPlaceholderText(/Buscar por título/i))
    await user.type(screen.getByPlaceholderText(/Buscar por título/i), 'inexistente')
    expect(screen.getByText('No hay registros.')).toBeInTheDocument()
    expect(screen.getAllByRole('checkbox')[0]).toBeDisabled()
  })

  it('tolera eventos no arreglo y maneja selección previa', () => {
    render(
      <EventoTable
        eventos={null}
        onEliminar={vi.fn()}
        onEditar={vi.fn()}
        selectedIds={[]}
        setSelectedIds={vi.fn()}
      />
    )
    expect(screen.getByText('No hay registros.')).toBeInTheDocument()
  })

  it('tolera campos faltantes en una fila', () => {
    render(
      <EventoTable
        eventos={[{ id: 7 }]}
        onEliminar={vi.fn()}
        onEditar={vi.fn()}
        selectedIds={[]}
        setSelectedIds={vi.fn()}
      />
    )
    expect(screen.getByText('Mostrando 1 registros')).toBeInTheDocument()
    // La fila sigue renderizando acciones pese a no tener título/lugar/fecha.
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeInTheDocument()
  })

  it('mantiene selección de fila ya marcada', () => {
    const setSelectedIds = vi.fn()
    const eventos = [{ id: 1, titulo: 'A', lugar: 'B', fecha_evento: '2026-01-01' }]
    render(
      <EventoTable
        eventos={eventos}
        onEliminar={vi.fn()}
        onEditar={vi.fn()}
        selectedIds={[1]}
        setSelectedIds={setSelectedIds}
      />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([])
  })
})

describe('NoticiaTable', () => {
  it('filtra, selecciona, muestra imagen y acciones', async () => {
    const onEditar = vi.fn()
    const onEliminar = vi.fn()
    const setSelectedIds = vi.fn()
    const noticias = [
      { id: 1, titulo: 'Noticia Uno', fecha: '2026-01-10', imagen: '/a.jpg' },
      { id: 2, titulo: 'Noticia Dos', fecha: '2026-02-20', imagen: '' },
    ]
    const { rerender } = render(
      <NoticiaTable noticias={noticias} cargando onEliminar={onEliminar} onEditar={onEditar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('Cargando...')).toBeInTheDocument()
    rerender(
      <NoticiaTable noticias={noticias} cargando={false} onEliminar={onEliminar} onEditar={onEditar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('Mostrando 2 registros')).toBeInTheDocument()
    expect(screen.getByAltText('Noticia Uno')).toBeInTheDocument()

    const user = userEvent.setup()
    await user.type(screen.getByPlaceholderText(/Buscar por título/i), 'Dos')
    expect(screen.getByText('Mostrando 1 registros')).toBeInTheDocument()

    const header = screen.getAllByRole('checkbox')[0]
    fireEvent.click(header)
    expect(setSelectedIds).toHaveBeenCalledWith([2])
    rerender(
      <NoticiaTable noticias={noticias} cargando={false} onEliminar={onEliminar} onEditar={onEditar} selectedIds={[2]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    expect(setSelectedIds).toHaveBeenCalledWith([])
    rerender(
      <NoticiaTable noticias={noticias} cargando={false} onEliminar={onEliminar} onEditar={onEditar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([2])
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }))
    expect(onEditar).toHaveBeenCalledWith(noticias[1])
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(onEliminar).toHaveBeenCalledWith(2)

    await user.clear(screen.getByPlaceholderText(/Buscar por título/i))
    await user.type(screen.getByPlaceholderText(/Buscar por título/i), 'zzz')
    expect(screen.getByText('No hay registros.')).toBeInTheDocument()
  })

  it('deselecciona una fila previamente seleccionada y tolera campos faltantes', () => {
    const setSelectedIds = vi.fn()
    const noticias = [{ id: 1, titulo: 'A', fecha: '2026-01-01' }]
    const { unmount } = render(
      <NoticiaTable
        noticias={noticias}
        onEliminar={vi.fn()}
        onEditar={vi.fn()}
        selectedIds={[1]}
        setSelectedIds={setSelectedIds}
      />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([])
    unmount()

    // Fila sin título ni fecha: los operadores || usan cadenas vacías.
    render(
      <NoticiaTable
        noticias={[{ id: 9 }]}
        onEliminar={vi.fn()}
        onEditar={vi.fn()}
        selectedIds={[]}
        setSelectedIds={setSelectedIds}
      />
    )
    expect(screen.getByText('Mostrando 1 registros')).toBeInTheDocument()
  })
})

describe('UsuariosTable', () => {
  it('filtra, selecciona, muestra roles y acciones', async () => {
    const onEditar = vi.fn()
    const onEliminar = vi.fn()
    const setSelectedIds = vi.fn()
    const usuarios = [
      { id: 1, username: 'admin1', email: 'admin@fti.cu', ci: '01010100001', rol: 'admin' },
      { id: 2, username: 'editor1', email: 'editor@fti.cu', ci: '01010100002', rol: 'editor' },
    ]
    const { rerender } = render(
      <UsuariosTable usuarios={usuarios} cargando onEliminar={onEliminar} onEditar={onEditar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('Cargando...')).toBeInTheDocument()
    rerender(
      <UsuariosTable usuarios={usuarios} cargando={false} onEliminar={onEliminar} onEditar={onEditar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('Mostrando 2 registros')).toBeInTheDocument()
    expect(screen.getByText('Administrador')).toBeInTheDocument()
    expect(screen.getAllByText('Editor').length).toBeGreaterThan(0)

    const user = userEvent.setup()
    await user.type(screen.getByPlaceholderText(/Buscar por nombre/i), 'editor')
    expect(screen.getByText('Mostrando 1 registros')).toBeInTheDocument()

    const header = screen.getAllByRole('checkbox')[0]
    fireEvent.click(header)
    expect(setSelectedIds).toHaveBeenCalledWith([2])
    rerender(
      <UsuariosTable usuarios={usuarios} cargando={false} onEliminar={onEliminar} onEditar={onEditar} selectedIds={[2]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    expect(setSelectedIds).toHaveBeenCalledWith([])
    rerender(
      <UsuariosTable usuarios={usuarios} cargando={false} onEliminar={onEliminar} onEditar={onEditar} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([2])
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }))
    expect(onEditar).toHaveBeenCalledWith(usuarios[1])
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(onEliminar).toHaveBeenCalledWith(2)

    await user.clear(screen.getByPlaceholderText(/Buscar por nombre/i))
    await user.type(screen.getByPlaceholderText(/Buscar por nombre/i), 'zzz')
    expect(screen.getByText('No hay registros.')).toBeInTheDocument()
  })

  it('tolera usuarios no arreglo y deselecciona fila marcada', () => {
    const setSelectedIds = vi.fn()
    const { rerender } = render(
      <UsuariosTable usuarios={null} cargando={false} onEliminar={vi.fn()} onEditar={vi.fn()} selectedIds={[]} setSelectedIds={setSelectedIds} />
    )
    expect(screen.getByText('No hay registros.')).toBeInTheDocument()

    const usuarios = [{ id: 1, username: 'u', email: 'u@fti.cu', ci: '01010100001', rol: 'admin' }]
    rerender(
      <UsuariosTable usuarios={usuarios} cargando={false} onEliminar={vi.fn()} onEditar={vi.fn()} selectedIds={[1]} setSelectedIds={setSelectedIds} />
    )
    fireEvent.click(screen.getAllByRole('checkbox')[1])
    expect(setSelectedIds).toHaveBeenCalledWith([])
  })
})
