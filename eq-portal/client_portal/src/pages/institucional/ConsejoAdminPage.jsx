import { useState, useEffect } from "react";
import { obtenerConsejo, crearConsejo, eliminarConsejo, actualizarConsejo, eliminarConsejoMasivo } from "../../services/institucionalService";
import ConsejoForm from "../../components/formularios/ConsejoForm";
import ConsejoTable from "../../components/tablas/consejo/ConsejoTable";

export default function ConsejoAdminPage() {
  const [datos, setDatos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [itemEditando, setItemEditando] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [mensajeExito, setMensajeExito] = useState("");
  const [mensajeError, setMensajeError] = useState("");

  // Paginación
  const [page, setPage] = useState(1);
  const [haySiguiente, setHaySiguiente] = useState(false);
  const [hayAnterior, setHayAnterior] = useState(false);

  const mostrarMensaje = (texto) => {
    setMensajeExito(texto);
    setTimeout(() => setMensajeExito(""), 3000);
  };
  const mostrarError = (texto) => {
    setMensajeError(texto);
    setTimeout(() => setMensajeError(""), 4000);
  };

  const cargar = async (pagina = page) => {
    try {
      setCargando(true);
      const res = await obtenerConsejo(pagina);
      setDatos(res.consejo);
      setHaySiguiente(res.haySiguiente);
      setHayAnterior(res.hayAnterior);
      setSelectedIds([]);
    } catch (error) {
      console.error(error);
      mostrarError("No se pudieron cargar los miembros del consejo.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(page); }, [page]);

  const handleGuardar = async (formData, imagenFile) => {
    try {
      if (itemEditando) {
        await actualizarConsejo(itemEditando.id, formData, imagenFile);
      } else {
        await crearConsejo(formData, imagenFile);
      }
      setItemEditando(null);
      setIsModalOpen(false);
      await cargar(page);
      mostrarMensaje(
        itemEditando ? "Miembro del consejo actualizado correctamente." : "Miembro del consejo creado correctamente."
      );
      return true;
    } catch (error) {
      console.error("Error al guardar miembro del consejo:", error.response?.data || error);
      const data = error.response?.data;
      let textoError = "Error al guardar miembro del consejo.";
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
    if (!window.confirm("¿Eliminar este miembro?")) return;
    try {
      await eliminarConsejo(id);
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      await cargar(page);
      mostrarMensaje("Miembro del consejo eliminado correctamente.");
    } catch (error) {
      console.error("Error al eliminar miembro del consejo:", error.response?.data || error);
      mostrarError("No se pudo eliminar el miembro del consejo.");
    }
  };

  const handleEliminarMasivo = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`¿Seguro que quieres eliminar ${selectedIds.length} miembros del consejo?`)) return;
    try {
      await eliminarConsejoMasivo(selectedIds);
      setSelectedIds([]);
      await cargar(page);
      mostrarMensaje(`${selectedIds.length} miembros del consejo eliminados correctamente.`);
    } catch (error) {
      console.error("Error al eliminar miembros del consejo:", error.response?.data || error);
      mostrarError("No se pudieron eliminar los miembros del consejo seleccionados.");
    }
  };

  return (
    <div>
      {mensajeExito && <div className="toast-success" role="status">{mensajeExito}</div>}
      {mensajeError && <div className="toast-error" role="alert">{mensajeError}</div>}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="dashboard-title" style={{ margin: 0 }}>Gestión de Miembros del Consejo de Dirección</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          {selectedIds.length > 0 && (
            <button onClick={handleEliminarMasivo} className="btn-danger">
              Eliminar Seleccionados ({selectedIds.length})
            </button>
          )}
          <button onClick={() => { setItemEditando(null); setIsModalOpen(true); }} className="btn-success">+ Nuevo miembro</button>
        </div>
      </div>

      <ConsejoTable datos={datos} onEditar={(d) => { setItemEditando(d); setIsModalOpen(true); }} onEliminar={handleEliminar} cargando={cargando} selectedIds={selectedIds} setSelectedIds={setSelectedIds} />

      {/* Controles de paginación */}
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

      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-contenido" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: '1.5rem' }}>{itemEditando ? "Editar" : "Nuevo"} Miembro</h2>
            <ConsejoForm onGuardar={handleGuardar} itemEditando={itemEditando} />
            <button onClick={() => setIsModalOpen(false)} className="btn-outline" style={{ marginTop: '1rem', width: '100%' }}>Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
}
