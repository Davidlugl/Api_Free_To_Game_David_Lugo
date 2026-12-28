import { useState } from 'react';
import './Conversation.css';

/**
 * Respuestas de un mensaje de ayuda y formulario para contestar.
 * `asAdmin` indica desde qué lado se mira; `onSend(texto)` guarda la respuesta.
 */
export default function Conversation({ replies, asAdmin = false, quickReplies = [], onSend }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await onSend(text);
      setText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="conversation">
      {replies.map((reply) => {
        const own = reply.from_admin === asAdmin;
        const author = own ? 'Tú' : reply.from_admin ? 'Soporte' : 'Usuario';
        return (
          <div key={reply.id} className={`conversation-reply${own ? ' own' : ''}`}>
            <small>{author} · {new Date(reply.created_at).toLocaleString('es')}</small>
            <p>{reply.body}</p>
          </div>
        );
      })}

      <form onSubmit={handleSubmit}>
        {quickReplies.length > 0 && (
          <div className="conversation-quick" role="group" aria-label="Respuestas rápidas">
            {quickReplies.map((quick) => (
              <button key={quick.label} type="button" className="chip" onClick={() => setText(quick.text)}>
                {quick.label}
              </button>
            ))}
          </div>
        )}
        <textarea
          required
          maxLength={2000}
          rows={3}
          aria-label="Respuesta"
          placeholder="Escribe una respuesta..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {error && <p className="conversation-error" role="alert">{error}</p>}
        <button type="submit" className="conversation-send" disabled={sending || !text.trim()}>
          {sending ? 'Enviando...' : 'Responder'}
        </button>
      </form>
    </div>
  );
}
