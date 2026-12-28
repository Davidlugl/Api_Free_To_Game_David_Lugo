import { Link } from 'react-router-dom';
import logo from '../assets/logo.png';
import { useAuthStore } from '../store/useAuthStore';
import './Header.css';

export default function Header() {
  const { user, logout } = useAuthStore();

  return (
    <header className="main-header glass-panel">
      <div className="header-container">
        <Link to="/" className="logo">
          <img src={logo} alt="" className="logo-img" />
          <span className="logo-text">Free To <span className="accent">Game</span></span>
        </Link>

        <nav className="main-nav">
          <Link to="/" className="nav-link">Inicio</Link>
          <Link to="/favoritos" className="nav-link">Favoritos</Link>
          <Link to="/ayuda" className="nav-link">Ayuda</Link>
          {user?.role === 'admin' && <Link to="/admin/mensajes" className="nav-link">Mensajes</Link>}
          <a href="https://www.freetogame.com/api-doc" target="_blank" rel="noreferrer" className="nav-link">Docs API</a>

          <div className="user-menu-web">
            <div className="user-avatar-web">
               {user?.name?.[0] || 'U'}
            </div>
            <button className="logout-button-web" onClick={logout}>Cerrar sesión</button>
          </div>
        </nav>
      </div>
    </header>
  );
}
