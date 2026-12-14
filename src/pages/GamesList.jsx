import React, { useState, useMemo } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  Plus,
  Users,
  ThumbsUp,
  X,
  HelpCircle,
  ChevronRight,
  History,
  Sparkles,
  FileText,
  Receipt,
} from 'lucide-react';
import { useAppContext } from '../context/AppContextObject';
import { useBackHandler } from '../context/backHooks';
import {
  isGamePast,
  parseGameDateTime,
  formatDayMonth,
  getGameBadge,
  formatCurrency,
  parseCurrencyInput,
  offsetDateISO,
  POSITION_SHORT,
} from '../utils/formatters';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import GameDetailModal from '../components/GameDetailModal';

const GamesList = () => {
  const { currentUser, groupMembers, games, addGame, updateAttendance } = useAppContext();
  const isAdmin = currentUser?.role === 'admin';

  const [tab, setTab] = useState('upcoming'); // 'upcoming' | 'history'
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState(null);
  const [bouncingGameId, setBouncingGameId] = useState(null);

  // Create Game form state
  const [date, setDate] = useState(() => offsetDateISO(1));
  const [time, setTime] = useState('20:00');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  useBackHandler(tab === 'history', () => {
    setTab('upcoming');
    return true;
  });

  useBackHandler(showCreateModal, () => {
    setShowCreateModal(false);
    return true;
  });

  useBackHandler(Boolean(selectedGameId), () => {
    setSelectedGameId(null);
    return true;
  });

  const { upcomingGames, pastGames } = useMemo(() => {
    const upcoming = [];
    const past = [];
    games.forEach((g) => {
      if (isGamePast(g.date, g.time)) {
        past.push(g);
      } else {
        upcoming.push(g);
      }
    });
    upcoming.sort(
      (a, b) => parseGameDateTime(a.date, a.time) - parseGameDateTime(b.date, b.time)
    );
    past.sort((a, b) => parseGameDateTime(b.date, b.time) - parseGameDateTime(a.date, a.time));
    return { upcomingGames: upcoming, pastGames: past };
  }, [games]);

  const displayedGames = tab === 'upcoming' ? upcomingGames : pastGames;

  const handleConfirm = (gameId) => {
    setBouncingGameId(gameId);
    updateAttendance(gameId, 'vou');
    setTimeout(() => {
      setBouncingGameId((prev) => (prev === gameId ? null : prev));
    }, 850);
  };

  const handleDecline = (gameId) => {
    updateAttendance(gameId, 'nao_vou');
  };

  const openCreateModal = () => {
    setDate(offsetDateISO(2));
    setTime('20:00');
    setLocation('');
    setPrice('');
    setNotes('');
    setFormError('');
    setShowCreateModal(true);
  };

  const handleCreateGame = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!date || !time) {
      setFormError('Informe a data e o horário do jogo.');
      return;
    }
    if (!location.trim()) {
      setFormError('Informe o local da partida.');
      return;
    }
    let parsedPrice = null;
    if (price.trim()) {
      const val = parseCurrencyInput(price);
      if (Number.isNaN(val) || val < 0) {
        setFormError('Valor por jogador inválido.');
        return;
      }
      parsedPrice = val;
    }

    const createdId = await addGame({
      date,
      time,
      location: location.trim(),
      notes: notes.trim(),
      pricePerPlayer: parsedPrice,
    });
    if (createdId) {
      setShowCreateModal(false);
      setTab(isGamePast(date, time) ? 'history' : 'upcoming');
    }
  };

  return (
    <div>
      {/* Page Header */}
      <div className="section-header">
        <div>
          <h2 className="section-title">
            <Calendar size={24} color="#39ff14" /> Jogos
          </h2>
          <p className="section-sub">Confirme presença e acompanhe a lista da pelada</p>
        </div>

        {isAdmin && (
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
            <Plus size={16} /> Marcar Jogo
          </button>
        )}
      </div>

      {/* Tabs: Próximos / Histórico */}
      <div className="segmented-control">
        <button
          type="button"
          className={`segmented-btn ${tab === 'upcoming' ? 'active' : ''}`}
          onClick={() => setTab('upcoming')}
        >
          <Sparkles size={15} />
          Próximos
          <span className="tab-count">{upcomingGames.length}</span>
        </button>
        <button
          type="button"
          className={`segmented-btn ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          <History size={15} />
          Histórico
          <span className="tab-count">{pastGames.length}</span>
        </button>
      </div>

      {/* Games List */}
      {displayedGames.length === 0 ? (
        tab === 'upcoming' ? (
          <EmptyState
            variant="soccer"
            title="Nenhum jogo marcado ainda ⚽"
            description={
              isAdmin
                ? 'Agende a próxima pelada para notificar toda a galera e liberar a lista de presença.'
                : 'Assim que o Admin marcar a próxima partida, você receberá uma notificação por aqui.'
            }
            action={
              isAdmin && (
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                  <Plus size={16} /> Marcar Primeiro Jogo
                </button>
              )
            }
          />
        ) : (
          <EmptyState
            variant="history"
            title="Histórico vazio por enquanto"
            description="Os jogos anteriores do grupo vão aparecer automaticamente aqui após acontecerem."
          />
        )
      ) : (
        <div className="stack">
          {displayedGames.map((game) => {
            const past = isGamePast(game.date, game.time);
            const { day, month, weekday } = formatDayMonth(game.date);
            const badge = getGameBadge(game.date, game.time);
            const responses = game.responses || {};

            const confirmed = groupMembers.filter((m) => responses[m.id]?.status === 'vou');
            const unanswered = groupMembers.filter((m) => !responses[m.id]);
            const myResponse = responses[currentUser.id];
            const myStatus = myResponse?.status;
            const isBouncing = bouncingGameId === game.id;

            return (
              <article
                key={game.id}
                className={`card ${!past ? 'card-active' : ''}`}
                style={{ padding: 16 }}
              >
                {/* Top Row: Date Pill + Details + Open Button */}
                <div
                  style={{ display: 'flex', gap: 13, alignItems: 'flex-start', cursor: 'pointer' }}
                  onClick={() => setSelectedGameId(game.id)}
                >
                  <div className={`date-pill-box ${past ? 'past' : ''}`}>
                    <span className="date-pill-day">{day}</span>
                    <span className="date-pill-month">{month}</span>
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row-between" style={{ gap: 6, marginBottom: 4 }}>
                      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                        <span
                          className={`badge ${
                            badge.tone === 'neon'
                              ? 'badge-neon'
                              : badge.tone === 'amber'
                              ? 'badge-amber'
                              : 'badge-muted'
                          }`}
                        >
                          {badge.label}
                        </span>
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: 'var(--text-secondary)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <Clock size={12} color="#39ff14" /> {weekday} • {game.time}
                        </span>
                      </div>

                      <ChevronRight size={18} color="#6c826c" style={{ flexShrink: 0 }} />
                    </div>

                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 16,
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        marginTop: 2,
                      }}
                    >
                      <MapPin size={15} color="#39ff14" style={{ flexShrink: 0 }} />
                      <span
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {game.location}
                      </span>
                    </div>

                    {game.pricePerPlayer && (
                      <div
                        style={{
                          fontSize: 12,
                          color: 'var(--accent-amber)',
                          marginTop: 4,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontWeight: 600,
                        }}
                      >
                        <Receipt size={12} /> {formatCurrency(game.pricePerPlayer)} / jogador
                      </div>
                    )}
                  </div>
                </div>

                {/* Notes */}
                {game.notes && (
                  <div
                    style={{
                      marginTop: 12,
                      padding: '9px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 13,
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                    }}
                  >
                    <FileText size={14} style={{ marginTop: 2, flexShrink: 0, color: '#6c826c' }} />
                    <span>{game.notes}</span>
                  </div>
                )}

                {/* Attendance Stats & Confirmed Players List */}
                <div className="divider" style={{ margin: '13px 0' }} />

                <div className="row-between" style={{ marginBottom: 10 }}>
                  <div className="row" style={{ gap: 6 }}>
                    <Users size={15} color="#39ff14" />
                    <span style={{ fontSize: 13, fontWeight: 700 }}>
                      {confirmed.length}{' '}
                      {confirmed.length === 1 ? 'confirmado' : 'confirmados'}
                    </span>
                  </div>

                  {myStatus === 'vou' && (
                    <button
                      type="button"
                      onClick={() => setSelectedGameId(game.id)}
                      className={`badge ${myResponse?.paid ? 'badge-neon' : 'badge-amber'}`}
                    >
                      {myResponse?.paid ? 'Seu pagto: Pago ✅' : 'Seu pagto: Pendente ⏳'}
                    </button>
                  )}
                </div>

                {confirmed.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                    {confirmed.map((player) => (
                      <div
                        key={player.id}
                        className="row"
                        style={{
                          gap: 6,
                          padding: '4px 10px 4px 4px',
                          borderRadius: 99,
                          background:
                            player.id === currentUser.id
                              ? 'rgba(57, 255, 20, 0.12)'
                              : 'rgba(255, 255, 255, 0.04)',
                          border: `1px solid ${
                            player.id === currentUser.id
                              ? 'rgba(57, 255, 20, 0.35)'
                              : 'var(--border-subtle)'
                          }`,
                          fontSize: 12,
                        }}
                      >
                        <Avatar user={player} size={22} highlight={player.id === currentUser.id} />
                        <span style={{ fontWeight: 600 }}>{player.name.split(' ')[0]}</span>
                        {player.position && (
                          <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700 }}>
                            {POSITION_SHORT[player.position]}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
                    Ninguém confirmou ainda — seja o primeiro!
                  </p>
                )}

                {/* Who hasn't responded yet */}
                {unanswered.length > 0 && (
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: 'rgba(245, 158, 11, 0.06)',
                      border: '1px solid rgba(245, 158, 11, 0.18)',
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <div
                      className="row"
                      style={{ gap: 6, color: 'var(--accent-amber)', fontWeight: 700, marginBottom: 3 }}
                    >
                      <HelpCircle size={13} />
                      <span>
                        Ainda não responderam ({unanswered.length})
                      </span>
                    </div>
                    <div style={{ color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {unanswered.map((p) => p.name.split(' ')[0]).join(', ')}
                    </div>
                  </div>
                )}

                {/* RSVP Buttons (upcoming games) */}
                {!past ? (
                  <div className="rsvp-grid">
                    <button
                      type="button"
                      className={`rsvp-btn vou ${myStatus === 'vou' ? 'selected' : ''} ${
                        isBouncing ? 'bursting' : ''
                      }`}
                      onClick={() => handleConfirm(game.id)}
                    >
                      <span className="thumbs-bounce-wrap">
                        <ThumbsUp
                          size={17}
                          className={isBouncing ? 'thumbs-bouncing' : ''}
                        />
                        {isBouncing && (
                          <span className="thumbs-pop-badge" aria-hidden="true">
                            👍
                          </span>
                        )}
                      </span>
                      <span>Vou ✅</span>
                    </button>

                    <button
                      type="button"
                      className={`rsvp-btn nao-vou ${myStatus === 'nao_vou' ? 'selected' : ''}`}
                      onClick={() => handleDecline(game.id)}
                    >
                      <X size={17} />
                      <span>Não vou ❌</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-ghost btn-full btn-sm"
                    style={{ marginTop: 12 }}
                    onClick={() => setSelectedGameId(game.id)}
                  >
                    Ver lista completa e pagamentos
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Create Game Modal (Admin) */}
      {showCreateModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowCreateModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Novo Jogo ⚽</h2>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  Todos os membros receberão uma notificação na hora
                </p>
              </div>
              <button
                type="button"
                className="close-btn"
                onClick={() => setShowCreateModal(false)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            {formError && <div className="alert-error">{formError}</div>}

            <form onSubmit={handleCreateGame}>
              <div className="input-row">
                <div className="field">
                  <label className="field-label" htmlFor="game-date">
                    Data *
                  </label>
                  <input
                    id="game-date"
                    type="date"
                    className="input"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="game-time">
                    Horário *
                  </label>
                  <input
                    id="game-time"
                    type="time"
                    className="input"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="game-location">
                  Local / Quadra *
                </label>
                <input
                  id="game-location"
                  type="text"
                  className="input"
                  placeholder="Ex: Arena Society Central — Quadra 2"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="game-price">
                  Valor por jogador (R$){' '}
                  <span style={{ color: 'var(--text-muted)' }}>(opcional)</span>
                </label>
                <input
                  id="game-price"
                  type="text"
                  inputMode="decimal"
                  className="input"
                  placeholder="Ex: 25,00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="game-notes">
                  Observações <span style={{ color: 'var(--text-muted)' }}>(opcional)</span>
                </label>
                <textarea
                  id="game-notes"
                  className="textarea"
                  placeholder="Ex: Chegar 15 min antes, levar colete ou chuteira society..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="input-row" style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Criar Jogo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Game Detail Sheet */}
      {selectedGameId && (
        <GameDetailModal
          gameId={selectedGameId}
          onClose={() => setSelectedGameId(null)}
        />
      )}
    </div>
  );
};

export default React.memo(GamesList);
