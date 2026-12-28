import { Suspense, useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import AppRoutes, { GuestRoutes } from './routes';
import Header from './components/Header';
import { useAuthStore } from './store/useAuthStore';
import './index.css';

function App() {
  const { isAuthenticated, _hasHydrated, checkSession } = useAuthStore();

  // Si la sesión guardada ya no es válida en el backend, se cierra
  useEffect(() => {
    if (_hasHydrated) checkSession();
  }, [_hasHydrated, checkSession]);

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
        <Suspense fallback={<div className="global-loader">Cargando...</div>}>
          <AppRoutes />
        </Suspense>
      </main>
    </BrowserRouter>
  );
}

export default App;
