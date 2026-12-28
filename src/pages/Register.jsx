import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthCard from '../components/AuthCard';
import { registerUser } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [message, setMessage] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((state) => state.login);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setMessage({ text: 'Las contraseñas no coinciden.', type: 'error' });
      return;
    }
    setLoading(true);
    setMessage({ text: '', type: '' });
    try {
      const { name, email, password } = form;
      const session = await registerUser({ name, email, password });
      login(session.user, session.token);
    } catch (error) {
      setMessage({ text: error.message, type: 'error' });
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Crear cuenta" message={message}>
      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <input
            type="text"
            name="name"
            required
            maxLength={60}
            autoComplete="name"
            aria-label="Nombre"
            placeholder="Nombre"
            value={form.name}
            onChange={handleChange}
          />
        </div>

        <div className="input-group">
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            aria-label="Email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
          />
        </div>

        <div className="input-group">
          <input
            type="password"
            name="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
            aria-label="Contraseña, mínimo 8 caracteres"
            placeholder="Contraseña (mínimo 8 caracteres)"
            value={form.password}
            onChange={handleChange}
          />
        </div>

        <div className="input-group">
          <input
            type="password"
            name="confirm"
            required
            autoComplete="new-password"
            aria-label="Repite la contraseña"
            placeholder="Repite la contraseña"
            value={form.confirm}
            onChange={handleChange}
          />
        </div>

        <button type="submit" className="login-button-web" disabled={loading}>
          {loading ? 'Creando cuenta...' : 'Suscribirme gratis'}
        </button>
      </form>

      <div className="signup-now">
        ¿Ya tienes cuenta? <Link to="/">Inicia sesión.</Link>
        {' · '}
        <Link to="/privacidad">Privacidad</Link>
      </div>
    </AuthCard>
  );
}
