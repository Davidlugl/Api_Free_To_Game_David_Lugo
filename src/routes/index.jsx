import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LoginWeb from '../components/LoginWeb';

const Home = React.lazy(() => import('../pages/Home'));
const GameDetail = React.lazy(() => import('../pages/GameDetail'));
const Register = React.lazy(() => import('../pages/Register'));
const Help = React.lazy(() => import('../pages/Help'));
const NotFound = React.lazy(() => import('../pages/NotFound'));

// Sin sesión: cualquier otra ruta muestra el login y, al entrar, se conserva la URL pedida
export function GuestRoutes() {
  return (
    <Routes>
      <Route path="/registro" element={<Register />} />
      <Route path="/ayuda" element={<Help />} />
      <Route path="*" element={<LoginWeb />} />
    </Routes>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/game/:id" element={<GameDetail />} />
      <Route path="/registro" element={<Navigate to="/" replace />} />
      <Route path="/ayuda" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
