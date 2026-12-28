import { useState } from 'react';
import { useFavoritesStore } from '../store/useFavoritesStore';
import './FavoriteButton.css';

export default function FavoriteButton({ game, className = '' }) {
  const isFavorite = useFavoritesStore((state) => state.favorites.some((item) => item.id === game.id));
  const toggle = useFavoritesStore((state) => state.toggle);
  const [saving, setSaving] = useState(false);

  const handleClick = async () => {
    setSaving(true);
    await toggle(game.id);
    setSaving(false);
  };

  return (
    <button
      type="button"
      className={`favorite-btn ${isFavorite ? 'is-favorite' : ''} ${className}`}
      aria-pressed={isFavorite}
      aria-label={`Favorito: ${game.title}`}
      title={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
      disabled={saving}
      onClick={handleClick}
    >
      {isFavorite ? '♥' : '♡'}
    </button>
  );
}
