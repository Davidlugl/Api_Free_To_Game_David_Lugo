import { useParams, Link } from 'react-router-dom';
import { useGameDetail } from '../hooks/useGameDetail';
import FavoriteButton from '../components/FavoriteButton';
import './GameDetail.css';

export default function GameDetail() {
  const { id } = useParams();
  const { game, loading, error } = useGameDetail(id);

  if (loading) {
    return (
      <div className="global-loader">
        <div className="spinner"></div>
        <p style={{ marginLeft: '1rem' }}>Cargando detalles del juego...</p>
      </div>
    );
  }

  if (error || !game) {
    return (
      <div className="alert alert-error" style={{ marginTop: '2rem' }}>
        <h2>Error al cargar el juego</h2>
        <p>{error || "Juego no encontrado"}</p>
        <Link to="/" className="btn-primary" style={{ display: 'inline-block', marginTop: '1rem' }}>
          Volver al inicio
        </Link>
      </div>
    );
  }

  return (
    <div className="game-detail-page animate-fade-in">
      <Link to="/" className="back-link">
        ← Volver a los juegos
      </Link>

      <div className="game-detail-header glass-panel">
        <div className="game-detail-image">
          <img src={game.thumbnail} alt={game.title} />
        </div>
        <div className="game-detail-info">
          <h1 className="game-detail-title">{game.title}</h1>
          <div className="game-status">
            <span className="status-badge">{game.status}</span>{' '}<FavoriteButton game={game} />
          </div>
          <p className="game-detail-desc">{game.short_description}</p>

          <div className="game-meta">
            <div className="meta-item">
              <span className="meta-label">Género</span>
              <span className="meta-value">{game.genre}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Plataforma</span>
              <span className="meta-value">{game.platform}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Editor</span>
              <span className="meta-value">{game.publisher}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Desarrollador</span>
              <span className="meta-value">{game.developer}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Fecha de lanzamiento</span>
              <span className="meta-value">{game.release_date}</span>
            </div>
          </div>

          <a href={game.game_url} target="_blank" rel="noreferrer" className="btn-primary play-btn">
            JUGAR AHORA 🎮
          </a>
        </div>
      </div>

      <div className="game-about glass-panel">
        <h2>Acerca de {game.title}</h2>
        {/* Renderizamos el contenido si tiene saltos de linea */}
        {game.description && game.description.split('\r\n').map((paragraph, idx) => (
          <p key={idx}>{paragraph}</p>
        ))}
      </div>

      {game.minimum_system_requirements && (
        <div className="system-reqs glass-panel">
          <h2>Requisitos mínimos del sistema</h2>
          <div className="reqs-grid">
            <div className="req-item">
              <strong>SO:</strong> {game.minimum_system_requirements.os}
            </div>
            <div className="req-item">
              <strong>Procesador:</strong> {game.minimum_system_requirements.processor}
            </div>
            <div className="req-item">
              <strong>Memoria:</strong> {game.minimum_system_requirements.memory}
            </div>
            <div className="req-item">
              <strong>Gráficos:</strong> {game.minimum_system_requirements.graphics}
            </div>
            <div className="req-item">
              <strong>Almacenamiento:</strong> {game.minimum_system_requirements.storage}
            </div>
          </div>
        </div>
      )}

      {game.screenshots && game.screenshots.length > 0 && (
        <div className="screenshots glass-panel">
          <h2>Capturas de pantalla</h2>
          <div className="screenshots-grid">
            {game.screenshots.map(screenshot => (
              <img
                key={screenshot.id}
                src={screenshot.image}
                alt={`Screenshot ${screenshot.id}`}
                className="screenshot-img"
                loading="lazy"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
