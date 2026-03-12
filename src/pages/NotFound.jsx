import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="animate-fade-in" style={{ textAlign: 'center', padding: '5rem 0' }}>
      <h1 style={{ fontSize: '4rem', color: 'var(--accent-color)', marginBottom: '1rem' }}>404</h1>
      <h2>Página No Encontrada</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
        El juego o página que buscas no existe.
      </p>
      <Link to="/" className="btn-primary">
        Volver al inicio
      </Link>
    </div>
  );
}
