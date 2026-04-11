import React, { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import './LoginWeb.css';

export default function LoginWeb() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState({ text: '', type: '' });
  const login = useAuthStore((state) => state.login);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email === 'admin@mail.com' && password === '123456') {
      setMessage({ text: 'Iniciando sesión correptamente...', type: 'success' });
      // Pequeño delay para que vean el mensaje verde
      setTimeout(() => {
        login({ name: 'David Santiago', email }, 'token_dummy_jwt');
      }, 1500);
    } else {
      setMessage({ text: 'Email o contraseña incorrectos esto no se deberia de mostar pero como las rutas estasn protegidas toca poner las credenciales correctas para entrar a la app solo es de prueba. (admin@mail.com / 123456)', type: 'error' });
    }
  };

  return (
    <div className="login-web-container">
      <div className="netflix-logo">FreeToGame</div>

      <div className="login-card-web">
        <h1>Iniciar sesión</h1>

        {message.text && (
          <div className={`alert alert-${message.type}`}>
            {message.type === 'error' ? '❌' : '✅'} {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
            />
          </div>

          <div className="input-group">
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña"
            />
          </div>

          <button type="submit" className="login-button-web">
            Iniciar sesión
          </button>
        </form>

        <div className="help-links">
          <label>
            <input type="checkbox" defaultChecked /> Recuérdame
          </label>
          <a href="#">¿Necesitas ayuda?</a>
        </div>

        <div className="signup-now">
          ¿Primera vez en FreeToGame? <a href="#">Suscríbete ahora.</a>
        </div>

        <p className="recaptcha-notice">
          Esta página está protegida por Diosito.
        </p>
      </div>
    </div>
  );
}
