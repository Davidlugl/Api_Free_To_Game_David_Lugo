import React from 'react';
import { Link } from 'react-router-dom';
import FavoriteButton from './FavoriteButton';
import './GameCard.css';

const GameCard = React.memo(({ game }) => {
  return (
    <div className="game-card-wrap">
      <Link to={`/game/${game.id}`} className="game-card glass-panel">
        <div className="game-card-image">
          <img src={game.thumbnail} alt={game.title} loading="lazy" />
          <span className="game-badge">{game.genre}</span>
        </div>
        <div className="game-card-content">
          <h3 className="game-title">{game.title}</h3>
          <p className="game-description">
            {game.short_description?.length > 80
              ? `${game.short_description.substring(0, 80)}...`
              : game.short_description}
          </p>
          <div className="game-footer">
            <span className="platform">{game.platform === 'PC (Windows)' ? '💻 PC' : '🌐 Web'}</span>
            <span className="free-tag">Gratis</span>
          </div>
        </div>
      </Link>
      <FavoriteButton game={game} />
    </div>
  );
});

export default GameCard;
