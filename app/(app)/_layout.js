import { Stack, Redirect } from 'expo-router';
import { useAuthStore } from '../../src/store/useAuthStore';

export default function AppLayout() {
  const { isAuthenticated } = useAuthStore();

  // Si no está autenticado, mandamos al login al entrar a cualquier ruta de esta carpeta
  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="index" options={{ title: 'Home' }} />
      <Stack.Screen name="game/[id]" options={{ title: 'Detalles del juego' }} />
    </Stack>
  );
}
