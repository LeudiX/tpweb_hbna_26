import { useState, useEffect } from "react";
import NoticiaTable from "../../components/tablas/tablasNoticias/NoticiaTable";
import NoticiaModal from "../../components/modals/NoticiaModal";
import {
  obtenerNoticias,
  crearNoticiaAdmin,
  eliminarNoticiaAdmin,
  actualizarNoticiaAdmin,
  eliminarNoticiasMasivo,
} from "../../services/noticiaService";

export default function NoticiasPage() {
  const [noticias, setNoticias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [itemEditando, setItemEditando] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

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

  const cargarNoticias = async (pagina = page) => {
    try {
      setCargando(true);
      const res = await obtenerNoticias(pagina);

      const lista = res.noticias || [];
      setNoticias(lista);
      setHaySiguiente(res.haySiguiente);
      setHayAnterior(res.hayAnterior);

      setSelectedIds((prev) =>
        prev.filter((id) => lista.some((n) => n.id === id))
      );
    } catch (error) {
      console.error(error);
      mostrarError("No se pudieron cargar las noticias.");
      setNoticias([]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarNoticias(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleGuardar = async (formData, imagen) => {
    const { confirmPassword, ...datosLimpios } = formData;
    const esEdicion = Boolean(itemEditando);
    try {
      if (esEdicion) {
        await actualizarNoticiaAdmin(itemEditando.id, datosLimpios, imagen);
      } else {
        await crearNoticiaAdmin(datosLimpios, imagen);
      }
      setItemEditando(null);
      setIsModalOpen(false);
      await cargarNoticias(page);
      mostrarMensaje(
        esEdicion ? "Noticia actualizada correctamente." : "Noticia creada correctamente."
      );
      return true;
    } catch (error) {
      console.error("Error al guardar noticia:", JSON.stringify(error.response?.data, null, 2));
      const data = error.response?.data;
      let textoError = "Error al guardar la noticia.";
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
    if (!window.confirm("¿Seguro que quieres eliminar esta noticia?")) return;
    try {
      await eliminarNoticiaAdmin(id);
      setSelectedIds((prev) => prev.filter((x) => x !== id));

      const quedan = noticias.length - 1;
      if (quedan <= 0 && page > 1) {
        setPage(page - 1);
      } else {
        await cargarNoticias(page);
      }

      mostrarMensaje("Noticia eliminada correctamente.");
    } catch (error) {
      console.error("Error al eliminar noticia:", error.response?.data || error);
      mostrarError("No se pudo eliminar la noticia.");
    }
  };

  const handleEliminarMasivo = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`¿Seguro que quieres eliminar ${selectedIds.length} noticias?`)) return;
    const cantidad = selectedIds.length;
    try {
      await eliminarNoticiasMasivo(selectedIds);
      setSelectedIds([]);

      const quedan = noticias.length - cantidad;
      if (quedan <= 0 && page > 1) {
        setPage(page - 1);
      } else {
        await cargarNoticias(page);
      }

      mostrarMensaje(`${cantidad} noticias eliminadas correctamente.`);
    } catch (error) {
      console.error("Error al eliminar noticias masivamente:", error.response?.data || error);
      mostrarError("No se pudieron eliminar las noticias seleccionadas.");
    }
  };

  const abrirModalCrear = () => { setItemEditando(null); setIsModalOpen(true); };
  const abrirModalEditar = (noticia) => { setItemEditando(noticia); setIsModalOpen(true); };

  return (
    <>
      {mensajeExito && <div className="toast-success" role="status">{mensajeExito}</div>}
      {mensajeError && <div className="toast-error" role="alert">{mensajeError}</div>}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <h1 className="dashboard-title" style={{ margin: 0 }}>Gestión de Noticias</h1>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {selectedIds.length > 0 && (
            <button onClick={handleEliminarMasivo} className="btn-danger">
              Eliminar Seleccionadas ({selectedIds.length})
            </button>
          )}
          <button onClick={abrirModalCrear} className="btn-success">
            + Publicar Noticia
          </button>
        </div>
      </div>

      <NoticiaTable
        noticias={noticias}
        onEliminar={handleEliminar}
        onEditar={abrirModalEditar}
        cargando={cargando}
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
      />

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

      <NoticiaModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onGuardar={handleGuardar}
        itemEditando={itemEditando}
      />
    </>
  );
}