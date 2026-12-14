import React from 'react';
import {
  X,
  MapPin,
  Clock,
  CheckCircle2,
  Hourglass,
  Users,
  HelpCircle,
  XCircle,
  Trash2,
  FileText,
  Receipt,
} from 'lucide-react';
import { useAppContext } from '../context/AppContextObject';
import {
  formatGameDateFull,
  formatCurrency,
  isGamePast,
  POSITION_SHORT,
  POSITION_META,
} from '../utils/formatters';
import Avatar from './Avatar';

const GameDetailModal = ({ gameId, onClose }) => {
  const { currentUser, groupMembers, games, togglePayment, deleteGame } = useAppContext();

  const game = games.find((g) => g.id === gameId);
  if (!game) return null;

  const isAdmin = currentUser?.role === 'admin';
  const past = isGamePast(game.date, game.time);
  const responses = game.responses || {};

  const confirmed = groupMembers.filter((m) => responses[m.id]?.status === 'vou');
  const declined = groupMembers.filter((m) => responses[m.id]?.status === 'nao_vou');
  const unanswered = groupMembers.filter((m) => !responses[m.id]);

  const paidCount = confirmed.filter((m) => responses[m.id]?.paid).length;
  const myResponse = responses[currentUser.id];
  const isMyConfirmed = myResponse?.status === 'vou';
  const isMyPaid = Boolean(myResponse?.paid);

  const handleDelete = () => {
    deleteGame(game.id);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className={`badge ${past ? 'badge-muted' : 'badge-neon'}`} style={{ marginBottom: 6 }}>
              {past ? 'Jogo encerrado' : 'Próximo jogo'}
            </span>
            <h2 className="modal-title" style={{ fontSize: 24 }}>
              {formatGameDateFull(game.date)}
            </h2>
          </div>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        {/* Meta Info */}
        <div
          style={{
            padding: 14,
            borderRadius: 14,
            background: 'var(--bg-input)',
            border: '1px solid var(--border-subtle)',
            marginBottom: 16,
          }}
          className="stack-sm"
        >
          <div className="row" style={{ fontSize: 14 }}>
            <Clock size={16} color="#39ff14" />
            <span>
              <strong>Horário:</strong> {game.time}
            </span>
          </div>
          <div className="row" style={{ fontSize: 14, alignItems: 'flex-start' }}>
            <MapPin size={16} color="#39ff14" style={{ marginTop: 2, flexShrink: 0 }} />
            <span>
              <strong>Local:</strong> {game.location}
            </span>
          </div>
          {game.pricePerPlayer && (
            <div className="row" style={{ fontSize: 14 }}>
              <Receipt size={16} color="#f59e0b" />
              <span>
                <strong>Valor por jogador:</strong> {formatCurrency(game.pricePerPlayer)}
              </span>
            </div>
          )}
          {game.notes && (
            <div className="row" style={{ fontSize: 13, color: 'var(--text-secondary)', alignItems: 'flex-start' }}>
              <FileText size={15} color="#9bb19b" style={{ marginTop: 2, flexShrink: 0 }} />
              <span>{game.notes}</span>
            </div>
          )}
        </div>

        {/* Member's Own Payment Status Banner */}
        <div
          style={{
            padding: 14,
            borderRadius: 14,
            marginBottom: 16,
            background: !isMyConfirmed
              ? 'rgba(255, 255, 255, 0.03)'
              : isMyPaid
              ? 'rgba(57, 255, 20, 0.1)'
              : 'rgba(245, 158, 11, 0.12)',
            border: `1px solid ${
              !isMyConfirmed
                ? 'var(--border-subtle)'
                : isMyPaid
                ? 'rgba(57, 255, 20, 0.35)'
                : 'rgba(245, 158, 11, 0.4)'
            }`,
          }}
        >
          <div className="row-between">
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                Seu status de pagamento
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, marginTop: 3 }}>
                {!isMyConfirmed ? (
                  <span style={{ color: 'var(--text-secondary)' }}>Você não confirmou presença</span>
                ) : isMyPaid ? (
                  <span style={{ color: 'var(--accent-neon)' }}>Pago ✅</span>
                ) : (
                  <span style={{ color: 'var(--accent-amber)' }}>Pendente ⏳</span>
                )}
              </div>
            </div>
            {isMyConfirmed && (
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: isMyPaid ? 'rgba(57, 255, 20, 0.16)' : 'rgba(245, 158, 11, 0.18)',
                  color: isMyPaid ? '#39ff14' : '#f59e0b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isMyPaid ? <CheckCircle2 size={22} /> : <Hourglass size={22} />}
              </div>
            )}
          </div>
        </div>

        {/* Confirmed Players + Payment Status */}
        <div style={{ marginBottom: 18 }}>
          <div className="row-between" style={{ marginBottom: 10 }}>
            <div className="row" style={{ gap: 6 }}>
              <Users size={16} color="#39ff14" />
              <h3 style={{ fontSize: 19, textTransform: 'uppercase' }}>
                Confirmados ({confirmed.length})
              </h3>
            </div>
            {confirmed.length > 0 && (
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                {paidCount} de {confirmed.length} jogadores pagaram
              </span>
            )}
          </div>

          {confirmed.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Nenhum jogador confirmado ainda.
            </p>
          ) : (
            <div className="stack-sm">
              {confirmed.map((player) => {
                const paid = Boolean(responses[player.id]?.paid);
                const posMeta = player.position ? POSITION_META[player.position] : null;
                return (
                  <div
                    key={player.id}
                    className="row-between"
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: 'var(--bg-input)',
                      border: `1px solid ${
                        player.id === currentUser.id
                          ? 'rgba(57, 255, 20, 0.28)'
                          : 'var(--border-subtle)'
                      }`,
                    }}
                  >
                    <div className="row" style={{ minWidth: 0 }}>
                      <Avatar user={player} size={34} highlight={player.id === currentUser.id} />
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 14,
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {player.name}{' '}
                          {player.id === currentUser.id && (
                            <span style={{ color: 'var(--accent-neon)', fontSize: 12 }}>(Você)</span>
                          )}
                        </div>
                        {player.position && (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              color: posMeta?.color || 'var(--text-secondary)',
                            }}
                          >
                            {POSITION_SHORT[player.position] || player.position} • {player.position}
                          </span>
                        )}
                      </div>
                    </div>

                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => togglePayment(game.id, player.id)}
                        className={`badge ${paid ? 'badge-neon' : 'badge-amber'}`}
                        style={{ padding: '6px 11px', fontSize: 12 }}
                        title="Clique para alternar o status de pagamento"
                      >
                        {paid ? 'Pago ✅' : 'Pendente ⏳'}
                      </button>
                    ) : (
                      <span className={`badge ${paid ? 'badge-neon' : 'badge-amber'}`}>
                        {paid ? 'Pago ✅' : 'Pendente ⏳'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Unanswered Players */}
        {unanswered.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div className="row" style={{ gap: 6, marginBottom: 8 }}>
              <HelpCircle size={15} color="#f59e0b" />
              <h3 style={{ fontSize: 17, textTransform: 'uppercase', color: 'var(--accent-amber)' }}>
                Sem resposta ({unanswered.length})
              </h3>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {unanswered.map((player) => (
                <div
                  key={player.id}
                  className="row"
                  style={{
                    gap: 6,
                    padding: '5px 10px 5px 6px',
                    borderRadius: 99,
                    background: 'rgba(245, 158, 11, 0.08)',
                    border: '1px solid rgba(245, 158, 11, 0.24)',
                    fontSize: 12,
                  }}
                >
                  <Avatar user={player} size={22} muted />
                  <span>{player.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Declined Players */}
        {declined.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div className="row" style={{ gap: 6, marginBottom: 8 }}>
              <XCircle size={15} color="#ef4444" />
              <h3 style={{ fontSize: 17, textTransform: 'uppercase', color: '#fca5a5' }}>
                Não vão ({declined.length})
              </h3>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {declined.map((player) => (
                <div
                  key={player.id}
                  className="row"
                  style={{
                    gap: 6,
                    padding: '5px 10px 5px 6px',
                    borderRadius: 99,
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.24)',
                    fontSize: 12,
                    color: '#fecaca',
                  }}
                >
                  <Avatar user={player} size={22} muted />
                  <span>{player.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {isAdmin && (
          <>
            <div className="divider" />
            <button
              type="button"
              className="btn btn-danger-outline btn-full btn-sm"
              onClick={handleDelete}
            >
              <Trash2 size={15} /> Excluir este jogo
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default GameDetailModal;
