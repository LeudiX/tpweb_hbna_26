import { useState, useEffect } from "react";
import { obtenerDepartamentos, 
  crearDepartamento, 
  eliminarDepartamento, 
  actualizarDepartamento,
  eliminarDepartamentosMasivo
} from "../../services/institucionalService";

import DepartamentoForm from "../../components/formularios/DepartamentoForm";
import DepartamentoTable from "../../components/tablas/departamento/DepartamentoTable";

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
      const res = await obtenerDepartamentos(pagina);
      setDatos(res.departamentos);
      setHaySiguiente(res.haySiguiente);
      setHayAnterior(res.hayAnterior);
      setSelectedIds([]); // Limpiamos la selección al recargar
    } catch (error) {
      console.error(error);
      mostrarError("No se pudieron cargar los departamentos.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(page); }, [page]);

  const handleGuardar = async (formData) => {
    try {
      if (itemEditando) {
        await actualizarDepartamento(itemEditando.id, formData);
      } else {
        await crearDepartamento(formData);
      }
      setItemEditando(null);
      setIsModalOpen(false);
      await cargar(page);
      mostrarMensaje(
        itemEditando ? "Departamento actualizado correctamente." : "Departamento creado correctamente."
      );
      return true;
    } catch (error) {
      console.error("Error al guardar departamento:", error.response?.data || error);
      const data = error.response?.data;
      let textoError = "Error al guardar departamento.";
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
    if (!window.confirm("¿Eliminar este departamento?")) return;
    try {
      await eliminarDepartamento(id);
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      await cargar(page);
      mostrarMensaje("Departamento eliminado correctamente.");
    } catch (error) {
      console.error("Error al eliminar departamento:", error.response?.data || error);
      mostrarError("No se pudo eliminar el departamento.");
    }
  };

  // Eliminar masivo
  const handleEliminarMasivo = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`¿Seguro que quieres eliminar ${selectedIds.length} departamentos?`)) return;
    try {
      await eliminarDepartamentosMasivo(selectedIds);
      setSelectedIds([]);
      await cargar(page);
      mostrarMensaje(`${selectedIds.length} departamentos eliminados correctamente.`);
    } catch (error) {
      console.error("Error al eliminar departamentos:", error.response?.data || error);
      mostrarError("No se pudieron eliminar los departamentos seleccionados.");
    }
  };

  return (
    <>
      {mensajeExito && <div className="toast-success" role="status">{mensajeExito}</div>}
      {mensajeError && <div className="toast-error" role="alert">{mensajeError}</div>}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="dashboard-title" style={{ margin: 0 }}>Gestión de Departamentos</h1>
        
        <div style={{ display: 'flex', gap: '1rem' }}>
            {/* BOTÓN DE ELIMINAR MASIVO (Solo aparece si hay algo seleccionado) */}
            {selectedIds.length > 0 && (
              <button onClick={handleEliminarMasivo} className="btn-danger">
                Eliminar Seleccionados ({selectedIds.length})
              </button>
            )}
          
            <button onClick={() => { setItemEditando(null); setIsModalOpen(true); }} className="btn-success">
              + Nuevo Departamento
            </button>
          </div>
        </div>

      <DepartamentoTable 
        datos={datos} 
        onEditar={(d) => { setItemEditando(d); setIsModalOpen(true); }} 
        onEliminar={handleEliminar} 
        cargando={cargando}
        selectedIds={selectedIds}       // <-- Pasamos la selección
        setSelectedIds={setSelectedIds} // <-- Pasamos el modificador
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
            <h2 style={{ marginBottom: '1.5rem' }}>{itemEditando ? "Editar" : "Nuevo"} Departamento</h2>
            <DepartamentoForm onGuardar={handleGuardar} itemEditando={itemEditando} />
            <button onClick={() => setIsModalOpen(false)} className="btn-outline" style={{ marginTop: '1rem', width: '100%' }}>Cancelar</button>
          </div>
        </div>
      )}
    </>
  );
}