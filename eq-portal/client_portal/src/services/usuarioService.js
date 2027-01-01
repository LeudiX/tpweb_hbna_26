import apiClient from './apiClient';

// Obtener usuarios (todos o por rol) con paginación
export const obtenerUsuarios = async (page = 1, rol = "all") => {
  try {
    const params = new URLSearchParams({
      page: String(page),
    });

    // Solo enviamos el filtro de rol cuando no es "todos"
    if (rol === "admin" || rol === "editor") {
      params.set("rol", rol);
    }

    const respuesta = await apiClient.get(`/usuarios/?${params.toString()}`);
    const datos = respuesta.data;
    return {
      usuarios: datos.results ? datos.results : datos,
      haySiguiente: datos.next !== null && datos.next !== undefined,
      hayAnterior: datos.previous !== null && datos.previous !== undefined,
    };
  } catch (error) {
    console.error("Error al obtener usuarios:", error);
    throw error;
  }
};

// Crear un nuevo administrador o editor
export const crearUsuario = async (datosUsuario) => {
  try {
    // El backend espera: username, password, email, ci y rol
    const respuesta = await apiClient.post('/usuarios/', datosUsuario);
    return respuesta.data;
  } catch (error) {
    console.error("Error al crear usuario:", error);
    throw error;
  }
};

// Eliminar un usuario por su id
export const eliminarUsuario = async (id) => {
  try {
    await apiClient.delete(`/usuarios/${id}/`);
  } catch (error) {
    console.error("Error al eliminar usuario:", error);
    throw error;
  }
};

export const actualizarUsuario = async (id, datos) => {
  try {
    const respuesta = await apiClient.patch(`/usuarios/${id}/`, datos);
    return respuesta.data;
  } catch (error) {
    console.error("Error al actualizar usuario:", error.response?.data || error);
    throw error;
  }
};

export const eliminarUsuariosMasivo = async (ids) => {
  try {
    const res = await apiClient.post('/usuarios/bulk-delete/', { ids });
    return res.data;
  } catch (error) {
    console.error("Error al eliminar usuarios:", error);
    throw error;
  }
};