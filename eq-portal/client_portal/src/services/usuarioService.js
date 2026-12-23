import apiClient from './apiClient';

// Funciones para manejar las resquest de los usuarios editores
export const obtenerEditores = async (page = 1) => {
  try {
    const respuesta = await apiClient.get(`/usuarios/editores/?page=${page}`);
    const datos = respuesta.data;
    return {
      editores: datos.results ? datos.results : datos,
      haySiguiente: datos.next !== null && datos.next !== undefined,
      hayAnterior: datos.previous !== null && datos.previous !== undefined,
    };
  } catch (error) {
    console.error("Error al obtener editores:", error);
    throw error;
  }
};

// Crear un nuevo editor
export const crearEditor = async (datosEditor) => {
  try {
    // El backend espera: username, password, email, ci
    const respuesta = await apiClient.post('/usuarios/editores/', datosEditor);
    return respuesta.data;
  } catch (error) {
    console.error("Error al crear editor:", error);
    throw error;
  }
};

// Eliminar un editor por su CI (que es su PK)
export const eliminarEditor = async (id) => {
  try {
    // Como definimos el CI como llave primaria, la URL queda: /editores/12345678/
    await apiClient.delete(`/usuarios/editores/${id}/`);
  } catch (error) {
    console.error("Error al eliminar editor:", error);
    throw error;
  }
};

export const actualizarEditor = async (id, datos) => {
  try {
    const respuesta = await apiClient.patch(`/usuarios/editores/${id}/`, datos);
    return respuesta.data;
  } catch (error) {
    console.error("Error al actualizar editor:", error.response?.data || error);
    throw error;
  }
};

export const eliminarEditoresMasivo = async (ids) => {
  const res = await apiClient.post('/usuarios/editores/bulk-delete/', { ids });
  return res.data;
};

// Funciones para manejar las resquest de los usuarios administradores
export const obtenerAdministradores = async (page = 1) => {
  const respuesta = await apiClient.get(`/usuarios/administradores/?page=${page}`);
  const datos = respuesta.data;
  return {
    administradores: datos.results ? datos.results : datos,
    haySiguiente: datos.next !== null && datos.next !== undefined,
    hayAnterior: datos.previous !== null && datos.previous !== undefined,
  };
};

export const crearAdministrador = async (datos) => {
  const respuesta = await apiClient.post('/usuarios/administradores/', datos);
  return respuesta.data;
};

export const eliminarAdministrador = async (id) => {
  await apiClient.delete(`/usuarios/administradores/${id}/`);
};

export const actualizarAdministrador = async (id, datos) => {
  try {
    const respuesta = await apiClient.patch(`/usuarios/administradores/${id}/`, datos);
    return respuesta.data;
  } catch (error) {
    console.error("Error al actualizar administrador:", error.response?.data || error);
    throw error;
  }
};

export const eliminarAdministradoresMasivo = async (ids) => {
  const res = await apiClient.post('/usuarios/administradores/bulk-delete/', { ids });
  return res.data;
};
