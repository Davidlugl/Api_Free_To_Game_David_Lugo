import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthCard from './AuthCard';
import { loginUser } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';

export default function LoginWeb() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((state) => state.login);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });
    try {
      const { user, token } = await loginUser({ email, password, remember });
      login(user, token, remember);
    } catch (error) {
      const hint = error.status === 401 ? ' Cuenta de prueba: admin@mail.com / 123456' : '';
      setMessage({ text: error.message + hint, type: 'error' });
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Iniciar sesión" message={message}>
      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <input
            type="email"
            required
            autoComplete="email"
            aria-label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
          />
        </div>

        <div className="input-group">
          <input
            type="password"
            required
            autoComplete="current-password"
            aria-label="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña"
          />
        </div>

        <button type="submit" className="login-button-web" disabled={loading}>
          {loading ? 'Entrando...' : 'Iniciar sesión'}
        </button>
      </form>

      <div className="help-links">
        <label>
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          /> Recuérdame
        </label>
        <Link to="/ayuda">¿Necesitas ayuda?</Link>
      </div>

      <div className="signup-now">
        ¿Primera vez en FreeToGame? <Link to="/registro">Suscríbete ahora.</Link>
      </div>

      <p className="recaptcha-notice">
        Esta página está protegida por Diosito.
      </p>
    </AuthCard>
  );
}
