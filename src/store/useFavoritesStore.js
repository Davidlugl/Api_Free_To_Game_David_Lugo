import { create } from 'zustand';
import { addFavorite, getFavorites, removeFavorite } from '../services/api';
import { useAuthStore } from './useAuthStore';

// Si el servidor dice que la sesión caducó, se comprueba y se cierra
function handleError(error, set) {
  if (error.status === 401) useAuthStore.getState().checkSession();
  set({ error: error.message });
}

export const useFavoritesStore = create((set, get) => ({
  favorites: [],
  loading: true,
  error: null,

  load: async (token) => {
    set({ favorites: [], loading: true, error: null });
    try {
      const favorites = await getFavorites(token);
      if (useAuthStore.getState().token === token) set({ favorites });
    } catch (error) {
      handleError(error, set);
    } finally {
      set({ loading: false });
    }
  },

  toggle: async (id) => {
    const { token } = useAuthStore.getState();
    set({ error: null });
    try {
      if (get().favorites.some((game) => game.id === id)) {
        await removeFavorite(id, token);
        set((state) => ({ favorites: state.favorites.filter((game) => game.id !== id) }));
      } else {
        const added = await addFavorite(id, token);
        set((state) => ({ favorites: [added, ...state.favorites] }));
      }
    } catch (error) {
      handleError(error, set);
    }
  },
}));
