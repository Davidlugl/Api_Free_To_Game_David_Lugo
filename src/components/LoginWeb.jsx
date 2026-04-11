import React, { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import './LoginWeb.css';

export default function LoginWeb() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = useAuthStore((state) => state.login);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email === 'admin@mail.com' && password === '123456') {
      login({ name: 'David Santiago', email }, 'token_dummy_jwt');
    } else {
      alert('Credenciales incorrectas (tip: admin@mail.com / 123456)');
    }
  };

  return (
    <div className="login-web-container">
      <div className="netflix-logo">FreeToGame</div>

      <div className="login-card-web">
        <h1>Iniciar sesión</h1>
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
