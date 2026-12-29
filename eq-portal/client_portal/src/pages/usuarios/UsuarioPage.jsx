import { useState, useEffect, useCallback } from "react";

import UsuariosTable from "../../components/tablas/tablaUsuarios/tablaUsuario";
import UsuarioModal from "../../components/modals/UsuarioModal";

import {
  obtenerUsuarios,
  crearUsuario,
  eliminarUsuario,
  actualizarUsuario,
  eliminarUsuariosMasivo,
} from "../../services/usuarioService";

export default function UsuariosPage() {
  const [mensajeExito, setMensajeExito] = useState("");
  const [mensajeError, setMensajeError] = useState("");
  const [erroresBackend, setErroresBackend] = useState(null);

  const [selectedIds, setSelectedIds] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [itemEditando, setItemEditando] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filtroRol, setFiltroRol] = useState("all");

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

  const cargarDatos = useCallback(async (pagina, filtro) => {
    try {
      setCargando(true);
      const resultado = await obtenerUsuarios(pagina, filtro);

      setUsuarios(resultado.usuarios);
      setHaySiguiente(resultado.haySiguiente);
      setHayAnterior(resultado.hayAnterior);

      // Limpiar selecciones que ya no existan
      setSelectedIds((prev) =>
        prev.filter((id) => resultado.usuarios.some((u) => u.id === id))
      );
    } catch (error) {
      console.error("Error al cargar usuarios:", error);

      if (error.response?.status === 403) {
        setMensajeError("No tienes permisos para ver los usuarios.");
        setTimeout(() => setMensajeError(""), 4000);
      }
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargarDatos(page, filtroRol);
  }, [cargarDatos, page, filtroRol]);

  const cambiarFiltro = (rol) => {
    setFiltroRol(rol);
    setPage(1);
    setSelectedIds([]);
  };

  const handleGuardar = async (formData) => {
    const { password, rol, ...resto } = formData;
    const datosLimpios = { ...resto };

    // La confirmación no se envía al backend
    delete datosLimpios.confirmPassword;

    // Solo se envía la contraseña si se escribió una nueva
    if (password && password.trim() !== "") {
      datosLimpios.password = password;
    }

    // El rol se envía tanto al crear como al editar
    if (rol) {
      datosLimpios.rol = rol;
    }

    setErroresBackend(null);

    try {
      const esEdicion = Boolean(itemEditando);

      if (esEdicion) {
        await actualizarUsuario(itemEditando.id, datosLimpios);
      } else {
        await crearUsuario(datosLimpios);
      }

      setErroresBackend(null);
      setItemEditando(null);
      setIsModalOpen(false);

      // Si se creó un usuario de otro rol, cambiamos el filtro para mostrarlo.
      if (!esEdicion && rol && rol !== filtroRol) {
        setFiltroRol(rol);
        setPage(1);
        mostrarMensaje("Guardado Satisfactoriamente");
        return true;
      }

      await cargarDatos(page, filtroRol);

      mostrarMensaje(
        esEdicion
          ? "Modificado Satisfactoriamente"
          : "Guardado Satisfactoriamente"
      );

      return true;
    } catch (error) {
      console.error("Error al guardar usuario:", error.response?.data || error);

      const status = error.response?.status;

      if (status === 400) {
        // Extraemos los mensajes específicos por campo para mostrarlos inline.
        // El backend responde con un objeto como: { ci: ["..."], email: ["..."] }
        const data = error.response?.data;
        const errores = {};
        if (data && typeof data === "object") {
          for (const [campo, valores] of Object.entries(data)) {
            if (Array.isArray(valores) && valores.length > 0) {
              errores[campo] = valores.join(" ");
            } else if (typeof valores === "string" && valores) {
              errores[campo] = valores;
            }
          }
        }
        if (Object.keys(errores).length > 0) {
          // Mostramos el error inline debajo de cada campo correspondiente
          setErroresBackend(errores);
        }
        // Siempre mostramos el toast general de validación
        mostrarError("Datos Incorrectos");
        return false;
      }

      let textoError = "Error al guardar el usuario.";
      if (status === 401 || status === 403) {
        textoError = "No tienes permisos para realizar esta acción.";
      }
      mostrarError(textoError);
      return false;
    }
  };

  const handleEliminar = async (id) => {
    if (!window.confirm("¿Seguro que quieres eliminar a este usuario?")) return;

    try {
      await eliminarUsuario(id);

      setSelectedIds((prev) => prev.filter((x) => x !== id));
      await cargarDatos(page, filtroRol);

      mostrarMensaje("Usuario eliminado correctamente.");
    } catch (error) {
      console.error("Error al eliminar usuario:", error);
      mostrarError("No se pudo eliminar el usuario.");
    }
  };

  const handleEliminarMasivo = async () => {
    if (selectedIds.length === 0) return;

    if (!window.confirm(`¿Seguro que quieres eliminar ${selectedIds.length} usuarios?`))
      return;

    const cantidad = selectedIds.length;

    try {
      await eliminarUsuariosMasivo(selectedIds);

      setSelectedIds([]);
      await cargarDatos(page, filtroRol);

      mostrarMensaje(`${cantidad} usuarios eliminados correctamente.`);
    } catch (error) {
      console.error("Error al eliminar usuarios masivamente:", error);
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
          marginBottom: "1rem",
        }}
      >
        <h1 className="dashboard-title" style={{ margin: 0 }}>
          Gestión de Usuarios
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
              setErroresBackend(null);
              setIsModalOpen(true);
            }}
            className="btn-success"
          >
            + Nuevo Usuario
          </button>
        </div>
      </div>

      {/* Filtros por rol */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
        {[
          { valor: "all", etiqueta: "Todos" },
          { valor: "admin", etiqueta: "Administradores" },
          { valor: "editor", etiqueta: "Editores" },
        ].map((filtro) => (
          <button
            key={filtro.valor}
            type="button"
            className="btn-outline"
            onClick={() => cambiarFiltro(filtro.valor)}
            style={
              filtroRol === filtro.valor
                ? { backgroundColor: "var(--color-primary)", color: "#fff" }
                : undefined
            }
          >
            {filtro.etiqueta}
          </button>
        ))}
      </div>

      <UsuariosTable
        usuarios={usuarios}
        onEliminar={handleEliminar}
        onEditar={(u) => {
          setItemEditando(u);
          setErroresBackend(null);
          setIsModalOpen(true);
        }}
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
        onValidacion={mostrarError}
        itemEditando={itemEditando}
        rolInicial={filtroRol === "admin" || filtroRol === "editor" ? filtroRol : "editor"}
        erroresBackend={erroresBackend}
      />
    </div>
  );
}