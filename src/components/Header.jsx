import { Link } from 'react-router-dom';
import './Header.css';

export default function Header() {
  return (
    <header className="main-header glass-panel">
      <div className="header-container">
        <Link to="/" className="logo">
          🎮 <span className="logo-text">FreeTo<span className="accent">Game</span></span>
        </Link>
        <nav className="main-nav">
          <Link to="/" className="nav-link">Inicio</Link>
          <a href="https://www.freetogame.com/api-doc" target="_blank" rel="noreferrer" className="nav-link">Docs API</a>
        </nav>
      </div>
    </header>
  );
}
