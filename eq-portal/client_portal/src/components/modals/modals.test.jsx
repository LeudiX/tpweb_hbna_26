import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import Modal from './Modal'
import EventoModal from './EventoModal'
import NoticiaModal from './NoticiaModal'
import UsuarioModal from './UsuarioModal'
import SuggestionModal from '../Suggestion/Suggestion'

/**
 * Pruebas de caja blanca de los modales.
 * Se cubren las ramas de apertura/cierre, propagación de clics, bloqueo
 * de scroll, títulos según modo edición y el flujo del buzón de sugerencias.
 */

describe('Modal', () => {
  it('no renderiza nada cuando está cerrado y restablece el scroll', () => {
    const { container, rerender } = render(
      <Modal isOpen onClose={vi.fn()} title="Título">
        <p>Contenido</p>
      </Modal>
    )
    expect(document.body.style.overflow).toBe('hidden')
    expect(screen.getByText('Contenido')).toBeInTheDocument()

    rerender(
      <Modal isOpen={false} onClose={vi.fn()} title="Título">
        <p>Contenido</p>
      </Modal>
    )
    expect(container.querySelector('.modal-overlay')).toBeNull()
    expect(document.body.style.overflow).toBe('unset')
  })

  it('cierra al hacer clic en el overlay y en el botón, pero no dentro del contenido', () => {
    const onClose = vi.fn()
    render(
      <Modal isOpen onClose={onClose} title="Mi modal">
        <button>Dentro</button>
      </Modal>
    )
    expect(screen.getByRole('heading', { name: 'Mi modal' })).toBeInTheDocument()

    // Clic dentro del contenido: no cierra.
    fireEvent.click(screen.getByRole('button', { name: 'Dentro' }))
    expect(onClose).not.toHaveBeenCalled()

    // Clic en el overlay: cierra.
    fireEvent.click(document.querySelector('.modal-overlay'))
    expect(onClose).toHaveBeenCalledTimes(1)

    // Botón de cerrar con aria-label.
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar modal' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

describe('Modales específicos', () => {
  it('EventoModal muestra título de creación/edición y botón Cancelar', () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <EventoModal isOpen onClose={onClose} onGuardar={vi.fn()} itemEditando={null} />
    )
    expect(screen.getByRole('heading', { name: 'Nuevo Evento' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onClose).toHaveBeenCalled()

    rerender(
      <EventoModal
        isOpen
        onClose={onClose}
        onGuardar={vi.fn()}
        itemEditando={{ id: 1, titulo: 'Evento' }}
      />
    )
    expect(screen.getByRole('heading', { name: 'Editar Evento' })).toBeInTheDocument()
  })

  it('NoticiaModal muestra título de creación/edición y cierra con Cancelar', () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <NoticiaModal isOpen onClose={onClose} onGuardar={vi.fn()} itemEditando={null} />
    )
    expect(screen.getByRole('heading', { name: 'Publicar Noticia' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onClose).toHaveBeenCalled()

    rerender(
      <NoticiaModal
        isOpen
        onClose={onClose}
        onGuardar={vi.fn()}
        itemEditando={{ id: 2, titulo: 'Noticia' }}
      />
    )
    expect(screen.getByRole('heading', { name: 'Editar Noticia' })).toBeInTheDocument()
  })

  it('UsuarioModal muestra título de creación/edición y cierra con Cancelar', () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <UsuarioModal
        isOpen
        onClose={onClose}
        onGuardar={vi.fn()}
        onValidacion={vi.fn()}
        rolInicial="editor"
        itemEditando={null}
      />
    )
    expect(screen.getByRole('heading', { name: 'Nuevo Usuario' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onClose).toHaveBeenCalled()

    rerender(
      <UsuarioModal
        isOpen
        onClose={onClose}
        onGuardar={vi.fn()}
        onValidacion={vi.fn()}
        rolInicial="admin"
        itemEditando={{ id: 3, username: 'u', email: 'u@fti.cu', ci: '01010100001', rol: 'admin' }}
      />
    )
    expect(screen.getAllByRole('heading', { name: 'Editar Usuario' }).length).toBeGreaterThan(0)
  })
})

describe('SuggestionModal', () => {
  it('no renderiza nada si está cerrado', () => {
    const { container } = render(<SuggestionModal isOpen={false} onClose={vi.fn()} />)
    expect(container.firstChild).toBeNull()
  })

  it('completa el formulario, envía y muestra el mensaje de éxito', () => {
    vi.useFakeTimers()
    const onClose = vi.fn()
    render(<SuggestionModal isOpen onClose={onClose} />)

    fireEvent.change(screen.getByLabelText('Nombre completo'), {
      target: { name: 'nombre', value: 'Ana' },
    })
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { name: 'correo', value: 'ana@fti.cu' },
    })
    fireEvent.change(screen.getByLabelText('Comentario'), {
      target: { name: 'comentario', value: 'Muy buena la web' },
    })
    fireEvent.submit(document.querySelector('form'))

    expect(screen.getByText('¡Gracias por tu sugerencia!')).toBeInTheDocument()

    // Tras 2.5s se cierra y limpia el formulario.
    vi.advanceTimersByTime(2500)
    expect(onClose).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('cierra con el botón ✕ y al hacer clic en overlay, sin cerrar dentro', () => {
    const onClose = vi.fn()
    render(<SuggestionModal isOpen onClose={onClose} />)

    fireEvent.click(document.querySelector('.modal-contenido'))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(document.querySelector('.modal-overlay'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
