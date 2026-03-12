import { Suspense } from 'react';
import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './routes';
import Header from './components/Header';
import './index.css';

function App() {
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
