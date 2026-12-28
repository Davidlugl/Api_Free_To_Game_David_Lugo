import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useAuthStore } from '../src/store/useAuthStore';

export default function RootLayout() {
  const { _hasHydrated, checkSession } = useAuthStore();

  // Si la sesión guardada ya no es válida en el backend, se cierra
  useEffect(() => {
    if (_hasHydrated) checkSession();
  }, [_hasHydrated, checkSession]);

  // Mientras lee los datos de almacenamiento, no muestra nada (puedes poner un loader)
  if (!_hasHydrated) return null;

  // Cada grupo protege sus rutas: (app) manda al login si no hay sesión
  // y (auth) manda a la app si ya la hay.
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(app)" />
      <Stack.Screen name="(auth)" />
    </Stack>
  );
}
