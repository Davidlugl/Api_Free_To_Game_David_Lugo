import React, { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useGames } from '../hooks/useGames';
import GameCard from '../components/GameCard';
import './Home.css';

const CATEGORIES = ['mmorpg', 'shooter', 'strategy', 'moba', 'racing', 'sports', 'social', 'sandbox'];
const CATEGORY_LABELS = {
  mmorpg: 'MMORPG', shooter: 'Shooter', strategy: 'Estrategia', moba: 'MOBA', 
  racing: 'Carreras', sports: 'Deportes', social: 'Social', sandbox: 'Sandbox'
};
const PLATFORMS = ['all', 'pc', 'browser'];
const PLATFORM_LABELS = { all: 'Todos', pc: 'PC', browser: 'Navegador' };

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  
  const currentCategory = searchParams.get('category') || '';
  const currentPlatform = searchParams.get('platform') || 'all';
  const currentSort = searchParams.get('sort') || 'relevance';

  const filters = useMemo(() => ({
    category: currentCategory,
    platform: currentPlatform,
    sort: currentSort
  }), [currentCategory, currentPlatform, currentSort]);

  const { games, loading, error } = useGames(filters);

  const updateFilter = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams);
  };

  return (
    <div className="home-page animate-fade-in">
      <section className="hero">
        <h1 className="hero-title">Descubre los mejores juegos <span className="accent">gratis</span></h1>
        <p className="hero-subtitle">Encuentra y sigue los mejores juegos gratuitos usando nuestro explorador.</p>
      </section>

      <section className="filters-section glass-panel">
        <div className="filter-group">
          <label htmlFor="platform">Plataforma</label>
          <select 
            id="platform" 
            value={currentPlatform} 
            onChange={(e) => updateFilter('platform', e.target.value)}
          >
            {PLATFORMS.map(p => (
              <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="category">Categoría</label>
          <select 
            id="category" 
            value={currentCategory} 
            onChange={(e) => updateFilter('category', e.target.value)}
          >
            <option value="">Todas las categorías</option>
            {CATEGORIES.map(c => (
              <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="sort">Ordenar por</label>
          <select 
            id="sort" 
            value={currentSort} 
            onChange={(e) => updateFilter('sort', e.target.value)}
          >
            <option value="relevance">Relevancia</option>
            <option value="release-date">Fecha de Lanzamiento</option>
            <option value="popularity">Popularidad</option>
            <option value="alphabetical">Alfabético</option>
          </select>
        </div>
      </section>

      {error && (
        <div className="error-message glass-panel">
          <p>⚠️ {error}</p>
        </div>
      )}

      {loading ? (
        <div className="games-loader">
          <div className="spinner"></div>
          <p>Cargando juegos...</p>
        </div>
      ) : (
        <div className="games-grid">
          {games && games.length > 0 ? (
            games.map(game => (
              <GameCard key={game.id} game={game} />
            ))
          ) : (
            <div className="no-results">
              <p>No se encontraron juegos con los filtros seleccionados.</p>
              <button 
                className="btn-primary" 
                style={{marginTop: '1rem'}}
                onClick={() => setSearchParams({})}
              >
                Limpiar Filtros
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
