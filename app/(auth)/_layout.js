import { Stack, Redirect } from 'expo-router';
import { useAuthStore } from '../../src/store/useAuthStore';

export default function AuthLayout() {
  const { isAuthenticated } = useAuthStore();

  // Al iniciar sesión o registrarse, se entra directamente a la app
  if (isAuthenticated) return <Redirect href="/" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" options={{ title: 'Iniciar Sesión' }} />
      <Stack.Screen name="register" options={{ title: 'Registrarse' }} />
    </Stack>
  );
}
