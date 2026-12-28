import { Link } from 'react-router-dom';
import logo from '../assets/logo.png';
import './LoginWeb.css';

/**
 * Tarjeta común de login, registro y ayuda.
 * Con `embedded` va dentro de la app (con cabecera), sin logo ni fondo propios.
 */
export default function AuthCard({ title, message, embedded = false, children }) {
  return (
    <div className={embedded ? 'login-web-embedded' : 'login-web-container'}>
      {!embedded && (
        <Link to="/" className="auth-logo">
          <img src={logo} alt="" /> Free To Game
        </Link>
      )}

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
