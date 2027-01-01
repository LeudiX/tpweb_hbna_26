import apiClient from './apiClient';

// 1. OBTENER TODOS LOS EVENTOS (Para la tabla del dashboard y la agenda pública)
export const obtenerEventos = async (page = 1) => {
  try {
    const respuesta = await apiClient.get(`/noticias/eventos/?page=${page}`);
    const datos = respuesta.data;

    // Si viene paginado
    if (datos && Array.isArray(datos.results)) {
      return {
        eventos: datos.results,
        haySiguiente: Boolean(datos.next),
        hayAnterior: Boolean(datos.previous),
        total: datos.count ?? datos.results.length,
      };
    }

    // Si por alguna razón viene como array plano
    const lista = Array.isArray(datos) ? datos : [];
    return {
      eventos: lista,
      haySiguiente: false,
      hayAnterior: false,
      total: lista.length,
    };
  } catch (error) {
    console.error("Error en eventoService:", error);
    throw new Error("Error al conectar con el servidor de eventos");
  }
};

export const crearEventoAdmin = async (datos) => {
  const respuesta = await apiClient.post('/noticias/eventos/', datos);
  return respuesta.data;
};

export const eliminarEventoAdmin = async (id) => {
  await apiClient.delete(`/noticias/eventos/${id}/`);
};

export const actualizarEventoAdmin = async (id, datos) => {
  const respuesta = await apiClient.put(`/noticias/eventos/${id}/`, datos);
  return respuesta.data;
};

export const eliminarEventosMasivo = async (ids) => {
  const res = await apiClient.post('/noticias/eventos/bulk-delete/', { ids });
  return res.data;
};