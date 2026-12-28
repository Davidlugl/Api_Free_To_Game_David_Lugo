import { Link } from 'react-router-dom';
import FavoriteButton from '../components/FavoriteButton';
import { useFavoritesStore } from '../store/useFavoritesStore';
import '../components/GameCard.css';
import './Home.css';

export default function Favorites() {
  const { favorites, loading } = useFavoritesStore();

  return (
    <div className="home-page animate-fade-in">
      <h1>Mis favoritos</h1>

      {loading ? (
        <div className="games-loader">
          <div className="spinner"></div>
          <p>Cargando favoritos...</p>
        </div>
      ) : (
        <div className="games-grid">
          {favorites.map((game) => (
            <div key={game.id} className="game-card-wrap">
              <Link to={`/game/${game.id}`} className="game-card glass-panel">
                <div className="game-card-image">
                  <img src={game.thumbnail} alt="" loading="lazy" />
                </div>
                <div className="game-card-content">
                  <h3 className="game-title">{game.title}</h3>
                </div>
              </Link>
              <FavoriteButton game={game} />
            </div>
          ))}
          {favorites.length === 0 && (
            <div className="no-results">
              <p>Todavía no tienes favoritos. Pulsa ♡ en un juego para guardarlo aquí.</p>
              <Link to="/" className="btn-primary" style={{ display: 'inline-block', marginTop: '1rem' }}>
                Ver juegos
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
