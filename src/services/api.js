/* global process */
// En la web la API está en el mismo origen. En móvil no existe "mismo origen", así que
// hay que indicar el servidor, por ejemplo EXPO_PUBLIC_API_URL=http://192.168.1.10:3001
const API_ORIGIN = (typeof process !== 'undefined' && process.env.EXPO_PUBLIC_API_URL) || '';
const API_URL = `${API_ORIGIN}/api`;

/**
 * Función genérica para realizar fetch manejando errores.
 * El error lanzado lleva `status` y el mensaje que envía el backend.
 */
async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (cause) {
    throw new Error('No se pudo conectar con el servidor. Revisa tu conexión.', { cause });
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.error || `Error en la petición (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

/**
 * Obtiene la lista de juegos, permitiendo filtros
 */
export async function getGames({ platform = 'all', category = '', sort = 'relevance' } = {}) {
  const params = new URLSearchParams();

  if (platform !== 'all') params.append('platform', platform);
  if (category) params.append('category', category);
  if (sort) params.append('sort-by', sort);

  const queryString = params.toString() ? `?${params.toString()}` : '';

  return request(`/games${queryString}`);
}

/**
 * Obtiene los detalles de un juego específico
 */
export async function getGameDetail(id) {
  if (!id) throw new Error("ID de juego requerido");
  return request(`/game?id=${encodeURIComponent(id)}`);
}

/** Autenticación: login y registro devuelven { user, token } */
export const loginUser = (credentials) =>
  request('/auth/login', { method: 'POST', body: credentials });

export const registerUser = (data) =>
  request('/auth/register', { method: 'POST', body: data });

export const getCurrentUser = (token) => request('/auth/me', { token });

export const logoutUser = (token) => request('/auth/logout', { method: 'POST', token });

/** Favoritos del usuario: { id, title, thumbnail } */
export const getFavorites = (token) => request('/favorites', { token });

export const addFavorite = (id, token) =>
  request(`/favorites?id=${id}`, { method: 'POST', token });

export const removeFavorite = (id, token) =>
  request(`/favorites?id=${id}`, { method: 'DELETE', token });

/** Envía un mensaje desde la pantalla de ayuda (con o sin sesión) */
export const sendSupportMessage = (data, token) =>
  request('/support', { method: 'POST', body: data, token });

/** Mensajes de ayuda propios, con sus respuestas */
export const getMySupportMessages = (token) => request('/support', { token });

export const replyToSupport = (id, body, token) =>
  request(`/support/replies?id=${id}`, { method: 'POST', body: { body }, token });

/** Mensajes de ayuda: solo para administradores */
export const replyAsAdmin = (id, body, token) =>
  request(`/admin/replies?id=${id}`, { method: 'POST', body: { body }, token });

export const deleteSupportMessage = (id, token) =>
  request(`/admin/messages?id=${id}`, { method: 'DELETE', token });

export const getSupportMessages = (token) => request('/admin/messages', { token });

export const setMessageStatus = (id, status, token) =>
  request(`/admin/messages?id=${id}`, { method: 'PATCH', body: { status }, token });
