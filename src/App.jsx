import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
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
import GamesList from './pages/GamesList';
import VaquinhaList from './pages/VaquinhaList';
import PaymentsList from './pages/PaymentsList';
import Profile from './pages/Profile';

const HOME_ROUTE = '/jogos';

const AppContent = () => {
  const { currentUser, currentGroup } = useAppContext();
  const { showToast } = useToast();
  const { consumeTopHandler } = useBackNavigation();
  const location = useLocation();
  const navigate = useNavigate();

  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Track visited tabs inside the app for natural back navigation
  const routeStackRef = useRef([HOME_ROUTE]);
  const isPoppingRef = useRef(false);
  const lastBackOnRootRef = useRef(0);

  useEffect(() => {
    document.title = currentGroup?.name
      ? `${currentGroup.name} — Gestão do Futebol`
      : 'Pelada FC — Gestão do Futebol';
  }, [currentGroup?.name]);

  // Reset route stack when user signs in/out
  useEffect(() => {
    routeStackRef.current = [HOME_ROUTE];
  }, [currentUser?.id]);

  // Keep in-app tab history stack updated & reset scroll cleanly
  useEffect(() => {
    if (!currentUser) return;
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
  }, [location.pathname, currentUser]);

  // Close Notifications drawer on back press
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

  // Central hardware/gesture back dispatcher invoked by Android MainActivity
  const handleHardwareBack = useCallback(() => {
    // 1. Close active modal, sheet, edit form, or sub-tab filter first
    if (consumeTopHandler()) {
      return 'handled';
    }

    // 2. If logged in, navigate back through visited tabs before ever reaching home
    if (currentUser) {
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

    // 3. Already at root screen: require double-back within 2s to minimize cleanly
    const now = Date.now();
    if (now - lastBackOnRootRef.current < 2000) {
      lastBackOnRootRef.current = 0;
      return 'minimize';
    }

    lastBackOnRootRef.current = now;
    showToast('Pressione voltar novamente para sair', 'info', 2000);
    return 'handled';
  }, [consumeTopHandler, currentUser, location.pathname, navigate, showToast]);

  // Expose back handler to native Android OnBackPressedDispatcher & Escape key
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
