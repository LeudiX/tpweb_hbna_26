import { useState, useEffect } from "react";
import { obtenerCentros, 
  crearCentro, 
  eliminarCentro, 
  actualizarCentro,
  eliminarCentrosMasivo
} from "../../services/institucionalService";

import CentroForm from "../../components/formularios/CentroForm";
import CentroTable from "../../components/tablas/centro/CentroTable";

export default function DepartamentosAdminPage() {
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
      const res = await obtenerCentros(pagina);
      setDatos(res.centros);
      setHaySiguiente(res.haySiguiente);
      setHayAnterior(res.hayAnterior);
      setSelectedIds([]); // Limpiamos la selección al recargar
    } catch (error) {
      console.error(error);
      mostrarError("No se pudieron cargar los centros.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(page); }, [page]);

  const handleGuardar = async (formData) => {
    try {
      if (itemEditando) {
        await actualizarCentro(itemEditando.id, formData);
      } else {
        await crearCentro(formData);
      }
      setItemEditando(null);
      setIsModalOpen(false);
      await cargar(page);
      mostrarMensaje(
        itemEditando ? "Centro actualizado correctamente." : "Centro creado correctamente."
      );
      return true;
    } catch (error) {
      console.error("Error al guardar centro:", error.response?.data || error);
      const data = error.response?.data;
      let textoError = "Error al guardar centro de desarrollo.";
      if (data && typeof data === "object") {
        textoError = Object.entries(data)
          .map(([campo, msgs]) => `${campo}: ${Array.isArray(msgs) ? msgs.join(" ") : msgs}`)
          .join(" | ");
      } else if (error.response?.status === 401) {
        textoError = "Sesión expirada. Iniciá sesión nuevamente.";
      }
      mostrarError(textoError);
      return false;
    }
  };

  const handleEliminar = async (id) => {
    if (!window.confirm("¿Eliminar este centro de desarrollo?")) return;
    try {
      await eliminarCentro(id);
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      await cargar(page);
      mostrarMensaje("Centro eliminado correctamente.");
    } catch (error) {
      console.error("Error al eliminar centro:", error.response?.data || error);
      mostrarError("No se pudo eliminar el centro.");
    }
  };

  // Eliminar masivo
  const handleEliminarMasivo = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`¿Seguro que quieres eliminar ${selectedIds.length} centros?`)) return;
    try {
      await eliminarCentrosMasivo(selectedIds);
      setSelectedIds([]);
      await cargar(page);
      mostrarMensaje(`${selectedIds.length} centros eliminados correctamente.`);
    } catch (error) {
      console.error("Error al eliminar centros:", error.response?.data || error);
      mostrarError("No se pudieron eliminar los centros seleccionados.");
    }
  };

  return (
    <>
      {mensajeExito && <div className="toast-success" role="status">{mensajeExito}</div>}
      {mensajeError && <div className="toast-error" role="alert">{mensajeError}</div>}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="dashboard-title" style={{ margin: 0 }}>Gestión de Centros de Desarrollo</h1>
        
        <div style={{ display: 'flex', gap: '1rem' }}>
            {/* BOTÓN DE ELIMINAR MASIVO (Solo aparece si hay algo seleccionado) */}
            {selectedIds.length > 0 && (
              <button onClick={handleEliminarMasivo} className="btn-danger">
                Eliminar Seleccionados ({selectedIds.length})
              </button>
            )}
          
            <button onClick={() => { setItemEditando(null); setIsModalOpen(true); }} className="btn-success">
              + Nuevo Centro
            </button>
          </div>
        </div>

      <CentroTable
        datos={datos} 
        onEditar={(d) => { setItemEditando(d); setIsModalOpen(true); }} 
        onEliminar={handleEliminar} 
        cargando={cargando}
        selectedIds={selectedIds}       
        setSelectedIds={setSelectedIds} 
      />      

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
            <h2 style={{ marginBottom: '1.5rem' }}>{itemEditando ? "Editar" : "Nuevo"} Centro</h2>
            <CentroForm onGuardar={handleGuardar} itemEditando={itemEditando} />
            <button onClick={() => setIsModalOpen(false)} className="btn-outline" style={{ marginTop: '1rem', width: '100%' }}>Cancelar</button>
          </div>
        </div>
      )}
    </>
  );
}