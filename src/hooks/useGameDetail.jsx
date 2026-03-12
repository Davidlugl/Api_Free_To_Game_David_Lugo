import { useState, useEffect } from 'react';
import { getGameDetail } from '../services/api';

export function useGameDetail(id) {
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) return;
    
    let isMounted = true;
    const fetchDetail = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getGameDetail(id);
        if (isMounted) {
          setGame(data);
        }
      } catch (err) {
        if (isMounted) {
          setError('No fue posible cargar la información del juego.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDetail();

    return () => {
      isMounted = false;
    };
  }, [id]);

  return { game, loading, error };
}
