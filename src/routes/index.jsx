import React from 'react';
import { Routes, Route } from 'react-router-dom';

const Home = React.lazy(() => import('../pages/Home'));
const GameDetail = React.lazy(() => import('../pages/GameDetail'));
const NotFound = React.lazy(() => import('../pages/NotFound'));

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/game/:id" element={<GameDetail />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
