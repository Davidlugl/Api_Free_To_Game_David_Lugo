import { useEffect, useState } from 'react';
import Conversation from '../components/Conversation';
import { QUICK_REPLIES, STATUSES, TOPICS } from '../constants/support';
import { deleteSupportMessage, getSupportMessages, replyAsAdmin, setMessageStatus } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import './AdminMessages.css';

const mailtoLink = ({ email, message }) =>
  `mailto:${email}?subject=${encodeURIComponent('Respuesta a tu mensaje de ayuda')}` +
  `&body=${encodeURIComponent(`\n\nTu mensaje:\n${message.slice(0, 500)}`)}`;

export default function AdminMessages() {
  const token = useAuthStore((state) => state.token);
  const [messages, setMessages] = useState(null);
  const [filter, setFilter] = useState('todos');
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

  const update = (id, change) =>
    setMessages((current) => current.map((item) => (item.id === id ? { ...item, ...change(item) } : item)));

  const changeStatus = async (id, status) => {
    setError('');
    try {
      await setMessageStatus(id, status, token);
      update(id, () => ({ status }));
    } catch (err) {
      setError(err.message);
    }
  };

  const sendReply = async (id, text) => {
    const reply = await replyAsAdmin(id, text, token);
    update(id, (item) => ({ status: 'respondido', replies: [...item.replies, reply] }));
  };

  const remove = async ({ id, name }) => {
    if (!window.confirm(`¿Borrar el mensaje de ${name} y sus respuestas? No se puede deshacer.`)) return;
    setError('');
    try {
      await deleteSupportMessage(id, token);
      setMessages((current) => current.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const count = (status) => messages.filter((item) => item.status === status).length;
  const visible = messages?.filter((item) => filter === 'todos' || item.status === filter);

  return (
    <div className="admin-messages animate-fade-in">
      <h1>Mensajes de ayuda</h1>

      {messages && (
        <div className="admin-filters" role="group" aria-label="Filtrar por estado">
          {Object.entries({ todos: 'Todos', ...STATUSES }).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="chip"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label} ({key === 'todos' ? messages.length : count(key)})
            </button>
          ))}
        </div>
      )}

      {error && <div className="alert alert-error" role="alert">⚠️ {error}</div>}
      {!messages && !error && <p className="admin-empty">Cargando mensajes...</p>}
      {visible?.length === 0 && <p className="admin-empty">No hay mensajes.</p>}

      {visible?.map((item) => (
        <article key={item.id} className="admin-message glass-panel">
          <header>
            <div>
              <strong>{item.name}</strong> <a href={`mailto:${item.email}`}>{item.email}</a>
              <div className="admin-date">
                {TOPICS[item.topic] ?? item.topic} · {new Date(item.created_at).toLocaleString('es')}
              </div>
            </div>
            <span className={`message-status ${item.status}`}>{STATUSES[item.status]}</span>
          </header>
          <p>{item.message}</p>

          <div className="admin-actions">
            <label>
              Estado
              <select value={item.status} onChange={(e) => changeStatus(item.id, e.target.value)}>
                {Object.entries(STATUSES).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>
            <button type="button" className="logout-button-web" onClick={() => remove(item)}>
              Borrar
            </button>
          </div>

          {item.has_account ? (
            <Conversation
              asAdmin
              replies={item.replies}
              quickReplies={QUICK_REPLIES}
              onSend={(text) => sendReply(item.id, text)}
            />
          ) : (
            <p className="admin-empty">
              Escribió sin iniciar sesión, así que no puede leer respuestas en la app.{' '}
              <a className="admin-mail" href={mailtoLink(item)}>Responder por correo</a>
            </p>
          )}
        </article>
      ))}
    </div>
  );
}
