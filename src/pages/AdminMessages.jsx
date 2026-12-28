import { useEffect, useState } from 'react';
import { getSupportMessages, setMessageStatus } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import './AdminMessages.css';

export default function AdminMessages() {
  const token = useAuthStore((state) => state.token);
  const [messages, setMessages] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    getSupportMessages(token)
      .then((data) => isMounted && setMessages(data))
      .catch((err) => isMounted && setError(err.message));
    return () => {
      isMounted = false;
    };
  }, [token]);

  const changeStatus = async (id, status) => {
    setError('');
    try {
      await setMessageStatus(id, status, token);
      setMessages((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="admin-messages animate-fade-in">
      <h1>Mensajes de ayuda</h1>

      {error && <div className="alert alert-error" role="alert">⚠️ {error}</div>}
      {!messages && !error && <p className="admin-empty">Cargando mensajes...</p>}
      {messages?.length === 0 && <p className="admin-empty">No hay mensajes.</p>}

      {messages?.map((item) => {
        const pending = item.status === 'pendiente';
        return (
          <article key={item.id} className="admin-message glass-panel">
            <header>
              <div>
                <strong>{item.name}</strong> <a href={`mailto:${item.email}`}>{item.email}</a>
                <div className="admin-date">{new Date(item.created_at).toLocaleString('es')}</div>
              </div>
              <span className={`admin-status ${item.status}`}>{item.status}</span>
            </header>
            <p>{item.message}</p>
            <button
              type="button"
              className="logout-button-web"
              onClick={() => changeStatus(item.id, pending ? 'resuelto' : 'pendiente')}
            >
              {pending ? 'Marcar como resuelto' : 'Volver a pendiente'}
            </button>
          </article>
        );
      })}
    </div>
  );
}
