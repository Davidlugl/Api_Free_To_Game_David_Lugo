import { useState, useEffect } from 'react';
import { getGames } from '../services/api';

export function useGames(filters) {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const fetchGames = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getGames(filters);
        if (isMounted) {
          setGames(data);
        }
      } catch (err) {
        if (isMounted) {
          setError('No pudimos cargar los juegos en este momento. Revisa tu conexión.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchGames();

    return () => {
      isMounted = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.platform, filters.category, filters.sort]);

  return { games, loading, error };
}
