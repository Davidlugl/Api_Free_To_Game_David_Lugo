import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthCard from '../components/AuthCard';
import { sendSupportMessage } from '../services/api';

const EMPTY_FORM = { name: '', email: '', message: '' };

export default function Help() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ text: '', type: '' });
    try {
      await sendSupportMessage(form);
      setForm(EMPTY_FORM);
      setStatus({ text: 'Hemos recibido tu mensaje. ¡Gracias!', type: 'success' });
    } catch (error) {
      setStatus({ text: error.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Ayuda" message={status}>
      <div className="help-faq">
        <details>
          <summary>¿Cómo creo una cuenta?</summary>
          <p>
            Es gratis: rellena tus datos en <Link to="/registro">Suscríbete</Link> y entrarás directamente.
          </p>
        </details>
        <details>
          <summary>He olvidado mi contraseña</summary>
          <p>Todavía no se puede recuperar automáticamente. Escríbenos con el email de tu cuenta.</p>
        </details>
        <details>
          <summary>¿Qué hace «Recuérdame»?</summary>
          <p>
            Mantiene tu sesión abierta 30 días en este navegador. No lo marques si usas un equipo compartido.
          </p>
        </details>
      </div>

      <h2 className="help-subtitle">Escríbenos</h2>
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
          <textarea
            name="message"
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            aria-label="Mensaje"
            placeholder="¿En qué podemos ayudarte?"
            value={form.message}
            onChange={handleChange}
          />
        </div>
        <button type="submit" className="login-button-web" disabled={loading}>
          {loading ? 'Enviando...' : 'Enviar mensaje'}
        </button>
      </form>

      <div className="signup-now">
        <Link to="/">← Volver a iniciar sesión</Link>
      </div>
    </AuthCard>
  );
}
