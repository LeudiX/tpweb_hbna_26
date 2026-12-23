import { useState, useEffect } from "react";

import UsuariosTable from "../../components/tablas/tablaUsuarios/tablaUsuario";
import UsuarioModal from "../../components/modals/UsuarioModal";

import {
  obtenerEditores,
  crearEditor,
  eliminarEditor,
  actualizarEditor,
  obtenerAdministradores,
  crearAdministrador,
  eliminarAdministrador,
  actualizarAdministrador,
  eliminarEditoresMasivo,
  eliminarAdministradoresMasivo,
} from "../../services/usuarioService";

import { useAuth } from "../../context/AuthContext";

export default function UsuariosPage({ tipo }) {
  const { user } = useAuth();
  const esEditor = tipo === "editores";

  const [mensajeExito, setMensajeExito] = useState("");
  const [mensajeError, setMensajeError] = useState("");

  const [selectedIds, setSelectedIds] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [itemEditando, setItemEditando] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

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

  const cargarDatos = async (pagina = page) => {
    try {
      setCargando(true);
      const resultado = esEditor
        ? await obtenerEditores(pagina)
        : await obtenerAdministradores(pagina);

      setUsuarios(esEditor ? resultado.editores : resultado.administradores);
      setHaySiguiente(resultado.haySiguiente);
      setHayAnterior(resultado.hayAnterior);

      // Limpiar seleccionados que ya no existan
      setSelectedIds((prev) =>
        prev.filter((id) => (esEditor ? resultado.editores : resultado.administradores).some((u) => u.id === id))
      );
    } catch (error) {
      console.error(error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    setSelectedIds([]);
    cargarDatos(page);
  }, [tipo, page]);

  const handleGuardar = async (formData) => {
    const { confirmPassword, password, ...resto } = formData;

    const datosLimpios = { ...resto };
    if (password && password.trim() !== "") {
      datosLimpios.password = password;
    }

    try {
      const esEdicion = Boolean(itemEditando);

      if (esEdicion) {
        if (esEditor) await actualizarEditor(itemEditando.id, datosLimpios);
        else await actualizarAdministrador(itemEditando.id, datosLimpios);
      } else {
        if (esEditor) await crearEditor(datosLimpios);
        else await crearAdministrador(datosLimpios);
      }

      setItemEditando(null);
      setIsModalOpen(false);
      await cargarDatos(page);

      mostrarMensaje(
        esEdicion
          ? `${esEditor ? "Editor" : "Administrador"} actualizado correctamente.`
          : `${esEditor ? "Editor" : "Administrador"} creado correctamente.`
      );

      return true;
    } catch (error) {
      console.error("Error al guardar usuario:", error.response?.data || error);

      const data = error.response?.data;
      let textoError = "Error al guardar el usuario.";
      if (data && typeof data === "object") {
        textoError = Object.values(data).flat().join(" ");
      }
      mostrarError(textoError);
      return false;
    }
  };

  const handleEliminar = async (id) => {
    if (!window.confirm("¿Seguro que quieres eliminar a este usuario?")) return;

    try {
      if (esEditor) await eliminarEditor(id);
      else await eliminarAdministrador(id);

      setSelectedIds((prev) => prev.filter((x) => x !== id));
      await cargarDatos(page);

      mostrarMensaje(
        `${esEditor ? "Editor" : "Administrador"} eliminado correctamente.`
      );
    } catch (error) {
      console.error("Error al eliminar usuario:", error.response?.data || error);
      mostrarError("No se pudo eliminar el usuario.");
    }
  };

  const handleEliminarMasivo = async () => {
    if (selectedIds.length === 0) return;

    const tipoTexto = esEditor ? "editores" : "administradores";
    if (
      !window.confirm(
        `¿Seguro que quieres eliminar ${selectedIds.length} ${tipoTexto}?`
      )
    )
      return;

    const cantidad = selectedIds.length;

    try {
      if (esEditor) await eliminarEditoresMasivo(selectedIds);
      else await eliminarAdministradoresMasivo(selectedIds);

      setSelectedIds([]);
      await cargarDatos(page);

      mostrarMensaje(
        `${cantidad} ${esEditor ? "editores" : "administradores"} eliminados correctamente.`
      );
    } catch (error) {
      console.error(
        "Error al eliminar masivamente:",
        error.response?.data || error
      );
      mostrarError("No se pudieron eliminar los usuarios seleccionados.");
    }
  };

  return (
    <div>
      {mensajeExito && (
        <div className="toast-success" role="status">
          {mensajeExito}
        </div>
      )}

      {mensajeError && (
        <div className="toast-error" role="alert">
          {mensajeError}
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "2rem",
        }}
      >
        <h1 className="dashboard-title" style={{ margin: 0 }}>
          Gestión de {esEditor ? "Editores" : "Administradores"}
        </h1>

        <div style={{ display: "flex", gap: "0.5rem" }}>
          {selectedIds.length > 0 && (
            <button onClick={handleEliminarMasivo} className="btn-danger">
              Eliminar Seleccionados ({selectedIds.length})
            </button>
          )}

          <button
            onClick={() => {
              setItemEditando(null);
              setIsModalOpen(true);
            }}
            className="btn-success"
          >
            + Nuevo {esEditor ? "Editor" : "Administrador"}
          </button>
        </div>
      </div>

      <UsuariosTable
        usuarios={usuarios}
        vistaActual={tipo}
        onEliminar={handleEliminar}
        onEditar={(u) => {
          setItemEditando(u);
          setIsModalOpen(true);
        }}
        currentUsername={user?.username}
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

      <UsuarioModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onGuardar={handleGuardar}
        itemEditando={itemEditando}
        tipo={tipo}
      />
    </div>
  );
}