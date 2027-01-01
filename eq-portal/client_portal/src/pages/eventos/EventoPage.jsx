import { useState, useEffect } from "react";
import EventoTable from "../../components/tablas/tablaEventos/EventoTable";
import EventoModal from "../../components/modals/EventoModal";
import {
  obtenerEventos,
  crearEventoAdmin,
  eliminarEventoAdmin,
  actualizarEventoAdmin,
  eliminarEventosMasivo,
} from "../../services/eventoService";

export default function EventosPage() {
  const [eventos, setEventos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [itemEditando, setItemEditando] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 👇 paginación
  const [page, setPage] = useState(1);
  const [haySiguiente, setHaySiguiente] = useState(false);
  const [hayAnterior, setHayAnterior] = useState(false);

  const [selectedIds, setSelectedIds] = useState([]);
  const [mensajeExito, setMensajeExito] = useState("");
  const [mensajeError, setMensajeError] = useState("");

  const mostrarMensaje = (texto) => {
    setMensajeExito(texto);
    setTimeout(() => setMensajeExito(""), 3000);
  };
  const mostrarError = (texto) => {
    setMensajeError(texto);
    setTimeout(() => setMensajeError(""), 4000);
  };

  const cargarEventos = async (pagina = page) => {
    try {
      setCargando(true);
      const res = await obtenerEventos(pagina);

      const lista = res.eventos || [];
      setEventos(lista);
      setHaySiguiente(res.haySiguiente);
      setHayAnterior(res.hayAnterior);

      setSelectedIds((prev) =>
        prev.filter((id) => lista.some((e) => e.id === id))
      );
    } catch (error) {
      console.error(error);
      mostrarError("No se pudieron cargar los eventos.");
      setEventos([]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarEventos(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleGuardar = async (formData) => {
    const esEdicion = Boolean(itemEditando);
    try {
      if (esEdicion) {
        await actualizarEventoAdmin(itemEditando.id, formData);
      } else {
        await crearEventoAdmin(formData);
      }
      setItemEditando(null);
      setIsModalOpen(false);

      // Si estás en la página 1, recarga; si estás en otra, puedes volver a 1 o recargar actual
      await cargarEventos(page);

      mostrarMensaje(
        esEdicion ? "Evento actualizado correctamente." : "Evento creado correctamente."
      );
      return true;
    } catch (error) {
      console.error("Error al guardar evento:", JSON.stringify(error.response?.data, null, 2));
      const data = error.response?.data;
      let textoError = "Error al guardar el evento.";
      if (data && typeof data === "object") {
        textoError = Object.entries(data)
          .map(([campo, msgs]) => `${campo}: ${Array.isArray(msgs) ? msgs.join(" ") : msgs}`)
          .join(" | ");
      }
      mostrarError(textoError);
      return false;
    }
  };

  const handleEliminar = async (id) => {
    if (!window.confirm("¿Seguro que quieres eliminar este evento?")) return;
    try {
      await eliminarEventoAdmin(id);
      setSelectedIds((prev) => prev.filter((x) => x !== id));

      // Si la página actual queda vacía y no es la 1, retrocede
      const quedanEnPagina = eventos.length - 1;
      if (quedanEnPagina <= 0 && page > 1) {
        setPage(page - 1); // el useEffect recargará
      } else {
        await cargarEventos(page);
      }

      mostrarMensaje("Evento eliminado correctamente.");
    } catch (error) {
      console.error("Error al eliminar evento:", error.response?.data || error);
      mostrarError("No se pudo eliminar el evento.");
    }
  };

  const handleEliminarMasivo = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`¿Seguro que quieres eliminar ${selectedIds.length} eventos?`)) return;
    const cantidad = selectedIds.length;
    try {
      await eliminarEventosMasivo(selectedIds);
      setSelectedIds([]);

      const quedan = eventos.length - cantidad;
      if (quedan <= 0 && page > 1) {
        setPage(page - 1);
      } else {
        await cargarEventos(page);
      }

      mostrarMensaje(`${cantidad} eventos eliminados correctamente.`);
    } catch (error) {
      console.error("Error al eliminar eventos masivamente:", error.response?.data || error);
      mostrarError("No se pudieron eliminar los eventos seleccionados.");
    }
  };

  const abrirModalCrear = () => { setItemEditando(null); setIsModalOpen(true); };
  const abrirModalEditar = (evento) => { setItemEditando(evento); setIsModalOpen(true); };

  return (
    <>
      {mensajeExito && <div className="toast-success" role="status">{mensajeExito}</div>}
      {mensajeError && <div className="toast-error" role="alert">{mensajeError}</div>}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <h1 className="dashboard-title" style={{ margin: 0 }}>Gestión de Eventos</h1>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {selectedIds.length > 0 && (
            <button onClick={handleEliminarMasivo} className="btn-danger">
              Eliminar Seleccionados ({selectedIds.length})
            </button>
          )}
          <button onClick={abrirModalCrear} className="btn-success">
            + Nuevo Evento
          </button>
        </div>
      </div>

      <EventoTable
        eventos={eventos}
        onEliminar={handleEliminar}
        onEditar={abrirModalEditar}
        cargando={cargando}
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
      />

      {/* 👇 Controles de paginación */}
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "1rem", marginTop: "1.5rem" }}>
        <button
          className="btn-outline"
          disabled={!hayAnterior || cargando}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          Anterior
        </button>
        <span>Página {page}</span>
        <button
          className="btn-outline"
          disabled={!haySiguiente || cargando}
          onClick={() => setPage((p) => p + 1)}
        >
          Siguiente
        </button>
      </div>

      <EventoModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onGuardar={handleGuardar}
        itemEditando={itemEditando}
      />
    </>
  );
}