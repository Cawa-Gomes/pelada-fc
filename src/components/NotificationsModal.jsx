import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, CheckCheck, Calendar, Coins, Users, Receipt } from 'lucide-react';
import { useAppContext } from '../context/AppContextObject';
import { formatRelativeTime } from '../utils/formatters';
import EmptyState from './EmptyState';

const TYPE_META = {
  new_game: { icon: Calendar, color: '#39ff14', bg: 'rgba(57, 255, 20, 0.14)' },
  vaquinha_completed: { icon: Coins, color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.16)' },
  new_member: { icon: Users, color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)' },
  payment_updated: { icon: Receipt, color: '#39ff14', bg: 'rgba(57, 255, 20, 0.14)' },
};

const NotificationsModal = ({ isOpen, onClose }) => {
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } =
    useAppContext();
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleOpenNotification = (notif) => {
    if (!notif.read) {
      markNotificationRead(notif.id);
    }
    if (notif.targetTab) {
      navigate(notif.targetTab);
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Notificações</h2>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              {unreadCount > 0
                ? `${unreadCount} não ${unreadCount === 1 ? 'lida' : 'lidas'}`
                : 'Tudo em dia por aqui'}
            </p>
          </div>

          <div className="row" style={{ gap: 8 }}>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={markAllNotificationsRead}
                title="Marcar todas como lidas"
              >
                <CheckCheck size={15} /> Ler todas
              </button>
            )}
            <button type="button" className="close-btn" onClick={onClose} aria-label="Fechar">
              <X size={18} />
            </button>
          </div>
        </div>

        {notifications.length === 0 ? (
          <EmptyState
            variant="notifications"
            title="Sem notificações ainda"
            description="Quando um novo jogo for marcado ou uma vaquinha bater a meta, você será avisado aqui."
          />
        ) : (
          <div className="stack-sm">
            {notifications.map((notif) => {
              const meta = TYPE_META[notif.type] || TYPE_META.new_game;
              const Icon = meta.icon;

              return (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => handleOpenNotification(notif)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '13px 14px',
                    borderRadius: 14,
                    background: notif.read ? 'rgba(255, 255, 255, 0.02)' : 'rgba(57, 255, 20, 0.06)',
                    border: `1px solid ${
                      notif.read ? 'var(--border-subtle)' : 'rgba(57, 255, 20, 0.28)'
                    }`,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 11,
                      background: meta.bg,
                      color: meta.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={18} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row-between" style={{ gap: 8 }}>
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: 14,
                          color: notif.read ? 'var(--text-secondary)' : '#fff',
                        }}
                      >
                        {notif.title}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
                        {formatRelativeTime(notif.createdAt)}
                      </span>
                    </div>
                    <p
                      style={{
                        fontSize: 13,
                        color: 'var(--text-secondary)',
                        marginTop: 3,
                        lineHeight: 1.4,
                      }}
                    >
                      {notif.message}
                    </p>
                  </div>

                  {!notif.read && (
                    <span
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: '50%',
                        background: 'var(--accent-neon)',
                        boxShadow: '0 0 8px var(--accent-neon)',
                        marginTop: 5,
                        flexShrink: 0,
                      }}
                      aria-label="Não lida"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsModal;
