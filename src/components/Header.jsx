import React from 'react';
import { Bell, Shield } from 'lucide-react';
import { useAppContext } from '../context/AppContextObject';

const Header = ({ onOpenNotifications }) => {
  const { currentUser, currentGroup, unreadCount } = useAppContext();

  const groupName = currentGroup?.name || 'Pelada FC';
  const isAdmin = currentUser?.role === 'admin';

  return (
    <header className="app-header">
      <div className="brand-lockup">
        <div className="brand-crest" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="32" r="24" stroke="#39ff14" strokeWidth="4" />
            <polygon points="32,17 42,25 38,37 26,37 22,25" fill="#39ff14" />
          </svg>
        </div>

        <div className="brand-title-wrap">
          <h1 className="brand-title">{groupName}</h1>
          <div className="brand-subtitle">
            {isAdmin ? (
              <span
                style={{
                  color: 'var(--accent-neon)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  fontWeight: 700,
                }}
              >
                <Shield size={11} /> Admin
              </span>
            ) : (
              <span>Membro</span>
            )}
            <span>•</span>
            <span style={{ letterSpacing: '0.06em', fontWeight: 600 }}>
              {currentGroup?.code}
            </span>
          </div>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className={`bell-btn ${unreadCount > 0 ? 'has-unread' : ''}`}
          onClick={onOpenNotifications}
          aria-label={`Notificações (${unreadCount} não lidas)`}
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="bell-badge" key={unreadCount}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};

export default React.memo(Header);
