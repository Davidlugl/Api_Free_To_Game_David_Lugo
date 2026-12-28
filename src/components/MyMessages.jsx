import { STATUSES, TOPICS } from '../constants/support';
import Conversation from './Conversation';

/** Mensajes de ayuda que ha enviado el usuario, con las respuestas de soporte. */
export default function MyMessages({ messages, onReply }) {
  return (
    <section className="my-messages">
      <h2 className="help-subtitle">Mis mensajes</h2>
      {messages.map((item) => (
        <details key={item.id}>
          <summary>
            {TOPICS[item.topic] ?? item.topic}{' '}
            <span className={`message-status ${item.status}`}>{STATUSES[item.status]}</span>
            <small>{new Date(item.created_at).toLocaleString('es')}</small>
          </summary>
          <p>{item.message}</p>
          <Conversation replies={item.replies} onSend={(text) => onReply(item.id, text)} />
        </details>
      ))}
    </section>
  );
}
