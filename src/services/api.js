const API_URL = '/api';

/**
 * Función genérica para realizar fetch manejando errores
 */
async function fetchWithError(url) {
  try {
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
      }
    });
    
    if (!response.ok) {
        throw new Error(`Error en la petición: ${response.status} ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error("API Fetch Error:", error);
    throw error;
  }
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
  
  return fetchWithError(`${API_URL}/games${queryString}`);
}

/**
 * Obtiene los detalles de un juego específico
 */
export async function getGameDetail(id) {
  if (!id) throw new Error("ID de juego requerido");
  return fetchWithError(`${API_URL}/game?id=${id}`);
}
