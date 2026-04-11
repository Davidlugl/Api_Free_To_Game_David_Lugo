import { Suspense } from 'react';
import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './routes';
import Header from './components/Header';
import LoginWeb from './components/LoginWeb'; // Importamos el login de web
import { useAuthStore } from './store/useAuthStore';
import './index.css';

function App() {
  const { isAuthenticated, _hasHydrated } = useAuthStore();

  // Esperar a que se carguen los datos locales
  if (!_hasHydrated) return null;

  // SI NO ESTÁ AUTENTICADO: Bloqueamos la App con el Login de Netflix
  if (!isAuthenticated) {
    return <LoginWeb />;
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
