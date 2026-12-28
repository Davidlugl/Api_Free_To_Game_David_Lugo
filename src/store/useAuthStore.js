/* global require */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { getCurrentUser, logoutUser } from '../services/api';

// "Recuérdame" marcado: localStorage. Sin marcar: sessionStorage, que se borra al cerrar la pestaña.
const webStorage = {
  getItem: (name) => sessionStorage.getItem(name) ?? localStorage.getItem(name),
  setItem: (name, value) => {
    const remember = JSON.parse(value).state.remember;
    (remember ? sessionStorage : localStorage).removeItem(name);
    (remember ? localStorage : sessionStorage).setItem(name, value);
  },
  removeItem: (name) => {
    sessionStorage.removeItem(name);
    localStorage.removeItem(name);
  },
};

// Detectar el entorno para elegir el almacenamiento.
// (React Native también define `window`, por eso se comprueba localStorage.)
const storageType = typeof localStorage !== 'undefined'
  ? webStorage
  : require('@react-native-async-storage/async-storage').default;

const LOGGED_OUT = { user: null, token: null, isAuthenticated: false };

export const useAuthStore = create(
  persist(
    (set, get) => ({
      ...LOGGED_OUT,
      remember: true,
      _hasHydrated: false,

      login: (userData, token, remember = true) => set({
        user: userData,
        token: token,
        isAuthenticated: true,
        remember,
      }),

      logout: () => {
        const { token } = get();
        set(LOGGED_OUT);
        // La sesión local ya está cerrada; si el servidor no responde, caducará sola.
        if (token) logoutUser(token).catch(() => {});
      },

      // Comprueba al abrir la app que la sesión guardada sigue siendo válida
      checkSession: async () => {
        const { token } = get();
        if (!token) return;
        try {
          const { user } = await getCurrentUser(token);
          if (get().token === token) set({ user });
        } catch (error) {
          if (error.status === 401 && get().token === token) set(LOGGED_OUT);
        }
      },

      setHasHydrated: (state) => set({ _hasHydrated: state }),
    }),
    {
      name: 'auth-storage-universal',
      storage: createJSONStorage(() => storageType),
      onRehydrateStorage: () => (state) => {
        state.setHasHydrated(true);
      },
    }
  )
);
