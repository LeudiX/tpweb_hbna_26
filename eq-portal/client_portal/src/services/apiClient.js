import axios from 'axios';

// Creamos una instancia personalizada de Axios para tener la url base de la api la comunicación entre el servidor y el client
const apiClient = axios.create({
  // Aquí ponemos la URL base de la api para no repetir la url. 
  baseURL: 'http://localhost:8000/api',
  timeout: 10000, // Si el servidor tarda más de 10 segundos, cancela la petición
  headers: {
    'Content-Type': 'application/json', // Decidmos qué tipo de formtato (JSON) tiene el cuerpo de la petición o la respuesta de la api axios
  },
});

// Variable para evitar múltiples peticiones de refresh simultáneas
let isRefreshing = false;
let refreshSubscribers = [];

// Función para notificar a los suscriptores cuando se obtiene un nuevo token
const onRefreshed = (token) => {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
};

// Añade una función suscriptora para reintentar peticiones pendientes tras el refresh
const addRefreshSubscriber = (cb) => {
  refreshSubscribers.push(cb);
};

// Rutas de lectura que son públicas (cualquier visitante puede verlas sin token).
const RUTAS_PUBLICAS_GET = [
  '/noticias/noticias/',
  '/noticias/eventos/',
  '/institucional/centros/',
  '/institucional/departamentos/',
  '/institucional/consejo/',
  '/institucional/feu/',
];

const esRutaPublicaGet = (url) =>
  RUTAS_PUBLICAS_GET.some((ruta) => url.includes(ruta));

// INTERCEPTOR DE PETICIONES: las peticiones de lectura (GET) a rutas públicas
// no llevan token. Los GET a rutas privadas y todos los métodos de escritura
// (POST/PUT/PATCH/DELETE) requieren autenticación y llevan el Bearer token.
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');

    // Si es GET a una ruta pública, no enviamos token.
    if (config.method && config.method.toLowerCase() === 'get' && esRutaPublicaGet(config.url)) {
      return config;
    }

    // En cualquier otro caso (GET privado o escritura), enviar token si existe.
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },

  (error) => Promise.reject(error)
);

// INTERCEPTOR DE RESPUESTA: renovamos el token si la petición original llevaba
// Authorization y recibió un 401 (token expirado).
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Si no es un 401, ya se intentó refresh, o la petición original no llevaba
    // token, rechazamos directamente.
    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      !originalRequest.headers?.Authorization
    ) {
      return Promise.reject(error);
    }

    // Si ya hay un refresh en curso, este request espera en cola
    if (isRefreshing) {
      return new Promise((resolve) => {
        addRefreshSubscriber((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          resolve(apiClient(originalRequest));
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = localStorage.getItem('refresh_token');
      if (!refreshToken) {
        throw new Error('No hay refresh token');
      }

      // Llamamos al endpoint de refresh de JWT
      const response = await axios.post(`${apiClient.defaults.baseURL}/token/refresh/`, {
        refresh: refreshToken,
      });

      const { access } = response.data;

      // Guardamos el nuevo access token
      localStorage.setItem('access_token', access);

      // Actualizamos el header de la petición original y la reintentamos
      originalRequest.headers.Authorization = `Bearer ${access}`;
      onRefreshed(access);

      return apiClient(originalRequest);
    } catch (refreshError) {
      // Si el refresh falla, limpiamos todo y redirigimos al login
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user_data');
      window.location.href = '/login';
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default apiClient;