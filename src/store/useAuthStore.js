import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// Detectar el entorno para elegir el almacenamiento
const storageType = typeof window !== 'undefined' 
  ? localStorage 
  : require('@react-native-async-storage/async-storage').default;

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      _hasHydrated: false,

      login: (userData, token) => set({
        user: userData,
        token: token,
        isAuthenticated: true,
      }),

      logout: () => set({
        user: null,
        token: null,
        isAuthenticated: false,
      }),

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
