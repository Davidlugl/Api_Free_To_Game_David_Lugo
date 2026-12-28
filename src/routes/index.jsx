import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LoginWeb from '../components/LoginWeb';
import { useAuthStore } from '../store/useAuthStore';

const Home = React.lazy(() => import('../pages/Home'));
const GameDetail = React.lazy(() => import('../pages/GameDetail'));
const Favorites = React.lazy(() => import('../pages/Favorites'));
const AdminMessages = React.lazy(() => import('../pages/AdminMessages'));
const Register = React.lazy(() => import('../pages/Register'));
const Help = React.lazy(() => import('../pages/Help'));
const Privacy = React.lazy(() => import('../pages/Privacy'));
const NotFound =React.lazy(() => import('../pages/NotFound'));

// Sin sesión: cualquier otra ruta muestra el login y, al entrar, se conserva la URL pedida
export function GuestRoutes() {
  return (
    <Routes>
      <Route path="/registro" element={<Register />} />
      <Route path="/ayuda" element={<Help />} />
      <Route path="/privacidad" element={<Privacy />} />
      <Route path="*" element={<LoginWeb />} />
    </Routes>
  );
}

export default function AppRoutes() {
  // Solo oculta la pantalla: quien protege los datos es el backend
  const isAdmin = useAuthStore((state) => state.user?.role === 'admin');

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/game/:id" element={<GameDetail />} />
      <Route path="/favoritos" element={<Favorites />} />
      <Route path="/ayuda" element={<Help />} />
      <Route path="/privacidad" element={<Privacy />} />
      {isAdmin &&<Route path="/admin/mensajes" element={<AdminMessages />} />}
      <Route path="/registro" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
