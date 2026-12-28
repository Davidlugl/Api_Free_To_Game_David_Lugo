import { Suspense, useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import AppRoutes, { GuestRoutes } from './routes';
import Header from './components/Header';
import { useAuthStore } from './store/useAuthStore';
import { useFavoritesStore } from './store/useFavoritesStore';
import './index.css';

function App() {
  const { isAuthenticated, token, _hasHydrated, checkSession } = useAuthStore();
  const loadFavorites = useFavoritesStore((state) => state.load);
  const favoritesError = useFavoritesStore((state) => state.error);

  // Si la sesión guardada ya no es válida en el backend, se cierra
  useEffect(() => {
    if (_hasHydrated) checkSession();
  }, [_hasHydrated, checkSession]);

  // Cada usuario carga sus propios favoritos al entrar
  useEffect(() => {
    if (token) loadFavorites(token);
  }, [token, loadFavorites]);

  // Esperar a que se carguen los datos locales
  if (!_hasHydrated) return null;

  // SI NO ESTÁ AUTENTICADO: solo login, registro y ayuda
  if (!isAuthenticated) {
    return (
      <BrowserRouter>
        <Suspense fallback={<div className="global-loader">Cargando...</div>}>
          <GuestRoutes />
        </Suspense>
      </BrowserRouter>
    );
  }

  // SI ESTÁ AUTENTICADO: Ver la App normal
  return (
    <BrowserRouter>
      <Header />
      <main className="container" style={{ paddingBottom: '3rem' }}>
        {favoritesError && (
          <div className="alert alert-error" role="alert">⚠️ Favoritos: {favoritesError}</div>
        )}
        <Suspense fallback={<div className="global-loader">Cargando...</div>}>
          <AppRoutes />
        </Suspense>
      </main>
    </BrowserRouter>
  );
}

export default App;
