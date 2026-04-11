import { Stack } from 'expo-router';
import { useAuthStore } from '../src/store/useAuthStore';
import LoginScreen from '../src/components/LoginScreen'; // Importamos el componente de Netflix

export default function RootLayout() {
  const { isAuthenticated, _hasHydrated } = useAuthStore();

  // 1. Mientras lee los datos de almacenamiento, no muestra nada (puedes poner un loader)
  if (!_hasHydrated) return null; 

  // 2. SI NO ESTÁ AUTENTICADO: Mostramos de entrada el componente de Login
  // Esto bloquea cualquier otra navegación y es lo primero que verá el usuario.
  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  // 3. SI ESTÁ AUTENTICADO: Cargamos la navegación normal de la app
  return (
    <Stack>
      <Stack.Screen name="(app)" options={{ headerShown: false }} />
    </Stack>
  );
}
