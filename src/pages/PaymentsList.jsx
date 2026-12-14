import React, { useMemo, useState } from 'react';
import {
  Receipt,
  CheckCircle2,
  Hourglass,
  MapPin,
  Clock,
  Users,
  Calendar,
} from 'lucide-react';
import { useAppContext } from '../context/AppContextObject';
import { useBackHandler } from '../context/backHooks';
import {
  formatGameDateShort,
  formatCurrency,
  isGamePast,
  parseGameDateTime,
  POSITION_SHORT,
} from '../utils/formatters';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';

const PaymentsList = () => {
  const { currentUser, groupMembers, games, togglePayment } = useAppContext();
  const isAdmin = currentUser?.role === 'admin';
  const [filter, setFilter] = useState('upcoming'); // 'upcoming' | 'all'

  const sortedGames = useMemo(() => {
    const upcoming = games
      .filter((g) => !isGamePast(g.date, g.time))
      .sort((a, b) => parseGameDateTime(a.date, a.time) - parseGameDateTime(b.date, b.time));
    const past = games
      .filter((g) => isGamePast(g.date, g.time))
      .sort((a, b) => parseGameDateTime(b.date, b.time) - parseGameDateTime(a.date, a.time));

    if (filter === 'upcoming' && upcoming.length > 0) return upcoming;
    return [...upcoming, ...past];
  }, [games, filter]);

  const upcomingCount = useMemo(
    () => games.filter((g) => !isGamePast(g.date, g.time)).length,
    [games]
  );

  useBackHandler(filter === 'all' && upcomingCount > 0 && upcomingCount < games.length, () => {
    setFilter('upcoming');
    return true;
  });

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">
            <Receipt size={24} color="#39ff14" /> Pagamentos
          </h2>
          <p className="section-sub">
            {isAdmin
              ? 'Toque no status de cada jogador confirmado para marcar como pago'
              : 'Confira seu status e o controle de pagamentos de cada jogo'}
          </p>
        </div>
      </div>

      {games.length > 0 && upcomingCount > 0 && upcomingCount < games.length && (
        <div className="segmented-control">
          <button
            type="button"
            className={`segmented-btn ${filter === 'upcoming' ? 'active' : ''}`}
            onClick={() => setFilter('upcoming')}
          >
            Próximos Jogos <span className="tab-count">{upcomingCount}</span>
          </button>
          <button
            type="button"
            className={`segmented-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Todos <span className="tab-count">{games.length}</span>
          </button>
        </div>
      )}

      {sortedGames.length === 0 ? (
        <EmptyState
          variant="payments"
          title="Nenhum pagamento para controlar"
          description="Quando um jogo for marcado e a galera confirmar presença, o controle de pagamentos aparecerá aqui."
        />
      ) : (
        <div className="stack">
          {sortedGames.map((game) => {
            const past = isGamePast(game.date, game.time);
            const responses = game.responses || {};
            const confirmedPlayers = groupMembers.filter(
              (m) => responses[m.id]?.status === 'vou'
            );
            const paidCount = confirmedPlayers.filter((m) => responses[m.id]?.paid).length;
            const totalConfirmed = confirmedPlayers.length;
            const pct = totalConfirmed > 0 ? Math.round((paidCount / totalConfirmed) * 100) : 0;
            const allPaid = totalConfirmed > 0 && paidCount === totalConfirmed;

            const myResponse = responses[currentUser.id];
            const isMyConfirmed = myResponse?.status === 'vou';
            const isMyPaid = Boolean(myResponse?.paid);

            return (
              <section
                key={game.id}
                className={`card ${!past ? 'card-active' : ''}`}
                style={{ padding: 16 }}
              >
                {/* Game Header */}
                <div className="row-between" style={{ alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div className="row" style={{ gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
                      <span className={`badge ${past ? 'badge-muted' : 'badge-neon'}`}>
                        <Calendar size={11} /> {formatGameDateShort(game.date)}
                      </span>
                      <span
                        style={{
                          fontSize: 12,
                          color: 'var(--text-secondary)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Clock size={12} /> {game.time}
                      </span>
                    </div>
                    <h3
                      style={{
                        fontSize: 20,
                        textTransform: 'uppercase',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <MapPin size={15} color="#39ff14" style={{ flexShrink: 0 }} />
                      <span>{game.location}</span>
                    </h3>
                  </div>

                  {game.pricePerPlayer && (
                    <span className="badge badge-amber">
                      {formatCurrency(game.pricePerPlayer)} / jog.
                    </span>
                  )}
                </div>

                {/* Member's Own Clear Payment Status Card */}
                <div
                  style={{
                    marginTop: 12,
                    padding: '11px 13px',
                    borderRadius: 12,
                    background: !isMyConfirmed
                      ? 'rgba(255, 255, 255, 0.03)'
                      : isMyPaid
                      ? 'rgba(57, 255, 20, 0.1)'
                      : 'rgba(245, 158, 11, 0.12)',
                    border: `1px solid ${
                      !isMyConfirmed
                        ? 'var(--border-subtle)'
                        : isMyPaid
                        ? 'rgba(57, 255, 20, 0.34)'
                        : 'rgba(245, 158, 11, 0.38)'
                    }`,
                  }}
                  className="row-between"
                >
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                      Seu status neste jogo
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, marginTop: 2 }}>
                      {!isMyConfirmed ? (
                        <span style={{ color: 'var(--text-muted)' }}>Presença não confirmada</span>
                      ) : isMyPaid ? (
                        <span style={{ color: 'var(--accent-neon)' }}>Pago ✅</span>
                      ) : (
                        <span style={{ color: 'var(--accent-amber)' }}>Pendente ⏳</span>
                      )}
                    </div>
                  </div>
                  {isMyConfirmed &&
                    (isMyPaid ? (
                      <CheckCircle2 size={22} color="#39ff14" />
                    ) : (
                      <Hourglass size={22} color="#f59e0b" />
                    ))}
                </div>

                {/* Payment Summary Bar */}
                <div style={{ marginTop: 14 }}>
                  <div className="row-between" style={{ marginBottom: 7, fontSize: 13 }}>
                    <span style={{ fontWeight: 700, color: '#fff' }}>
                      {paidCount} de {totalConfirmed}{' '}
                      {totalConfirmed === 1 ? 'jogador pagou' : 'jogadores pagaram'}
                    </span>
                    {game.pricePerPlayer && totalConfirmed > 0 ? (
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        <strong style={{ color: 'var(--accent-neon)' }}>
                          {formatCurrency(paidCount * game.pricePerPlayer)}
                        </strong>{' '}
                        / {formatCurrency(totalConfirmed * game.pricePerPlayer)}
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: allPaid ? 'var(--accent-neon)' : 'var(--accent-amber)',
                        }}
                      >
                        {pct}%
                      </span>
                    )}
                  </div>

                  <div className="progress-track">
                    <div
                      className={`progress-fill ${allPaid ? '' : 'amber'}`}
                      style={{ transform: `scaleX(${pct / 100})` }}
                    />
                  </div>
                </div>

                {/* Confirmed Players List */}
                <div className="divider" style={{ margin: '14px 0 12px' }} />

                {confirmedPlayers.length === 0 ? (
                  <div
                    className="row"
                    style={{
                      fontSize: 13,
                      color: 'var(--text-muted)',
                      padding: '6px 2px',
                    }}
                  >
                    <Users size={15} />
                    <span>Nenhum jogador confirmado neste jogo ainda.</span>
                  </div>
                ) : (
                  <div className="stack-sm">
                    {confirmedPlayers.map((player) => {
                      const paid = Boolean(responses[player.id]?.paid);
                      const isMe = player.id === currentUser.id;

                      return (
                        <div
                          key={player.id}
                          className="row-between"
                          style={{
                            padding: '10px 12px',
                            borderRadius: 12,
                            background: 'var(--bg-input)',
                            border: `1px solid ${
                              isMe ? 'rgba(57, 255, 20, 0.25)' : 'var(--border-subtle)'
                            }`,
                          }}
                        >
                          <div className="row" style={{ minWidth: 0 }}>
                            <Avatar user={player} size={34} highlight={isMe} />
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
                                {isMe && (
                                  <span style={{ fontSize: 12, color: 'var(--accent-neon)' }}>
                                    (Você)
                                  </span>
                                )}
                              </div>
                              {player.position && (
                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                  {POSITION_SHORT[player.position]} • {player.position}
                                </div>
                              )}
                            </div>
                          </div>

                          {isAdmin ? (
                            <button
                              type="button"
                              onClick={() => togglePayment(game.id, player.id)}
                              className={`badge ${paid ? 'badge-neon' : 'badge-amber'}`}
                              style={{
                                padding: '7px 12px',
                                fontSize: 12,
                                boxShadow: paid
                                  ? '0 0 14px rgba(57, 255, 20, 0.2)'
                                  : undefined,
                              }}
                              aria-label={`Marcar ${player.name} como ${paid ? 'Pendente' : 'Pago'}`}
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
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default React.memo(PaymentsList);
