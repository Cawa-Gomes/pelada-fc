import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ToastProvider } from './context/ToastContext';
import { useToast } from './context/toastHooks';
import { BackNavigationProvider } from './context/BackNavigationContext';
import { useBackNavigation, useBackHandler } from './context/backHooks';
import { AppProvider } from './context/AppContext';
import { useAppContext } from './context/AppContextObject';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import NotificationsModal from './components/NotificationsModal';
import Toast from './components/Toast';
import Auth from './pages/Auth';
import GroupSetup from './pages/GroupSetup';
import GamesList from './pages/GamesList';
import VaquinhaList from './pages/VaquinhaList';
import PaymentsList from './pages/PaymentsList';
import Profile from './pages/Profile';

const HOME_ROUTE = '/jogos';

const LoadingScreen = () => (
  <div
    className="app-shell auth-shell"
    style={{ alignItems: 'center', gap: 14, textAlign: 'center' }}
  >
    <div
      style={{
        width: 64,
        height: 64,
        borderRadius: 18,
        background: 'linear-gradient(145deg, rgba(57, 255, 20, 0.22), rgba(17, 26, 17, 0.95))',
        border: '1.5px solid rgba(57, 255, 20, 0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Loader2 size={30} color="#39ff14" className="spin" />
    </div>
    <p style={{ color: 'var(--text-secondary)', fontSize: 14, fontWeight: 600 }}>
      Conectando ao Pelada FC...
    </p>
  </div>
);

const AppContent = () => {
  const { authLoading, authUser, currentUser, currentGroup } = useAppContext();
  const { showToast } = useToast();
  const { consumeTopHandler } = useBackNavigation();
  const location = useLocation();
  const navigate = useNavigate();

  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const routeStackRef = useRef([HOME_ROUTE]);
  const isPoppingRef = useRef(false);
  const lastBackOnRootRef = useRef(0);

  const isInGroup = Boolean(authUser && currentUser && currentGroup);

  useEffect(() => {
    document.title = currentGroup?.name
      ? `${currentGroup.name} — Gestão do Futebol`
      : 'Pelada FC — Gestão do Futebol';
  }, [currentGroup?.name]);

  useEffect(() => {
    routeStackRef.current = [HOME_ROUTE];
  }, [currentUser?.id, currentGroup?.id]);

  useEffect(() => {
    if (!isInGroup) return;
    const path = location.pathname || HOME_ROUTE;
    if (isPoppingRef.current) {
      isPoppingRef.current = false;
    } else {
      const stack = routeStackRef.current;
      if (stack[stack.length - 1] !== path) {
        stack.push(path);
        if (stack.length > 30) {
          stack.shift();
        }
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname, isInGroup]);

  useBackHandler(notificationsOpen, () => {
    setNotificationsOpen(false);
    return true;
  });

  const handleOpenNotifications = useCallback(() => {
    setNotificationsOpen(true);
  }, []);

  const handleCloseNotifications = useCallback(() => {
    setNotificationsOpen(false);
  }, []);

  const handleHardwareBack = useCallback(() => {
    if (consumeTopHandler()) {
      return 'handled';
    }

    if (isInGroup) {
      const stack = routeStackRef.current;
      if (stack.length > 1) {
        stack.pop();
        const previousPath = stack[stack.length - 1] || HOME_ROUTE;
        isPoppingRef.current = true;
        navigate(previousPath, { replace: true });
        return 'handled';
      }

      if (location.pathname !== HOME_ROUTE) {
        routeStackRef.current = [HOME_ROUTE];
        isPoppingRef.current = true;
        navigate(HOME_ROUTE, { replace: true });
        return 'handled';
      }
    }

    const now = Date.now();
    if (now - lastBackOnRootRef.current < 2000) {
      lastBackOnRootRef.current = 0;
      return 'minimize';
    }

    lastBackOnRootRef.current = now;
    showToast('Pressione voltar novamente para sair', 'info', 2000);
    return 'handled';
  }, [consumeTopHandler, isInGroup, location.pathname, navigate, showToast]);

  useEffect(() => {
    window.__peladaHandleBack = handleHardwareBack;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        consumeTopHandler();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (window.__peladaHandleBack === handleHardwareBack) {
        delete window.__peladaHandleBack;
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleHardwareBack, consumeTopHandler]);

  if (authLoading) {
    return (
      <>
        <Toast />
        <LoadingScreen />
      </>
    );
  }

  if (!authUser) {
    return (
      <>
        <Toast />
        <Auth />
      </>
    );
  }

  if (!currentGroup) {
    return (
      <>
        <Toast />
        <GroupSetup />
      </>
    );
  }

  return (
    <div className="app-shell">
      <Toast />
      <Header onOpenNotifications={handleOpenNotifications} />
      <main className="page-content">
        <div className="page-transition" key={location.pathname}>
          <Routes>
            <Route path="/" element={<Navigate to="/jogos" replace />} />
            <Route path="/jogos" element={<GamesList />} />
            <Route path="/vaquinha" element={<VaquinhaList />} />
            <Route path="/pagamentos" element={<PaymentsList />} />
            <Route path="/perfil" element={<Profile />} />
            <Route path="*" element={<Navigate to="/jogos" replace />} />
          </Routes>
        </div>
      </main>
      <BottomNav />
      <NotificationsModal
        isOpen={notificationsOpen}
        onClose={handleCloseNotifications}
      />
    </div>
  );
};

function App() {
  return (
    <ToastProvider>
      <BackNavigationProvider>
        <AppProvider>
          <BrowserRouter>
            <AppContent />
          </BrowserRouter>
        </AppProvider>
      </BackNavigationProvider>
    </ToastProvider>
  );
}

export default App;
