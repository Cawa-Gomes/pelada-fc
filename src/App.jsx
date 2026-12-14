import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { useAppContext } from './context/AppContextObject';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import NotificationsModal from './components/NotificationsModal';
import Toast from './components/Toast';
import Auth from './pages/Auth';
import GamesList from './pages/GamesList';
import VaquinhaList from './pages/VaquinhaList';
import PaymentsList from './pages/PaymentsList';
import Profile from './pages/Profile';

const AppContent = () => {
  const { currentUser, currentGroup } = useAppContext();
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    document.title = currentGroup?.name
      ? `${currentGroup.name} — Gestão do Futebol`
      : 'Pelada FC — Gestão do Futebol';
  }, [currentGroup?.name]);

  if (!currentUser) {
    return (
      <>
        <Toast />
        <Auth />
      </>
    );
  }

  return (
    <div className="app-shell">
      <Toast />
      <Header onOpenNotifications={() => setNotificationsOpen(true)} />
      <main className="page-content">
        <Routes>
          <Route path="/" element={<Navigate to="/jogos" replace />} />
          <Route path="/jogos" element={<GamesList />} />
          <Route path="/vaquinha" element={<VaquinhaList />} />
          <Route path="/pagamentos" element={<PaymentsList />} />
          <Route path="/perfil" element={<Profile />} />
          <Route path="*" element={<Navigate to="/jogos" replace />} />
        </Routes>
      </main>
      <BottomNav />
      <NotificationsModal
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />
    </div>
  );
};

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
