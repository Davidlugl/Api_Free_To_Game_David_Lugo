import { Link } from 'react-router-dom';
import './LoginWeb.css';

/** Marco común de las pantallas sin sesión: login, registro y ayuda */
export default function AuthCard({ title, message, children }) {
  return (
    <div className="login-web-container">
      <Link to="/" className="netflix-logo">FreeToGame</Link>

      <div className="login-card-web">
        <h1>{title}</h1>

        {message?.text && (
          <div className={`alert alert-${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>
            {message.type === 'error' ? '❌' : '✅'} {message.text}
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
