import React, { useState, useMemo } from 'react';
import {
  Coins,
  Plus,
  X,
  CheckCircle2,
  Sparkles,
  Trash2,
  ChevronDown,
  ChevronUp,
  Target,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useAppContext } from '../context/AppContextObject';
import { useBackHandler } from '../context/backHooks';
import {
  formatCurrency,
  parseCurrencyInput,
  formatRelativeTime,
} from '../utils/formatters';
import EmptyState from '../components/EmptyState';

function fireGoalConfetti() {
  const colors = ['#39ff14', '#f59e0b', '#ffffff', '#22c55e'];
  confetti({
    particleCount: 95,
    spread: 75,
    origin: { y: 0.65 },
    colors,
  });
  setTimeout(() => {
    confetti({
      particleCount: 60,
      angle: 60,
      spread: 55,
      origin: { x: 0.08, y: 0.68 },
      colors,
    });
    confetti({
      particleCount: 60,
      angle: 120,
      spread: 55,
      origin: { x: 0.92, y: 0.68 },
      colors,
    });
  }, 180);
}

const VaquinhaList = () => {
  const { currentUser, caixinhas, addCaixinha, addContribution, deleteCaixinha } =
    useAppContext();
  const isAdmin = currentUser?.role === 'admin';

  const [filter, setFilter] = useState('all'); // 'all' | 'active' | 'completed'
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [fundTarget, setFundTarget] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  // Create form
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [description, setDescription] = useState('');
  const [createError, setCreateError] = useState('');

  // Contribution form
  const [contribAmount, setContribAmount] = useState('');
  const [contribNote, setContribNote] = useState('');
  const [contribError, setContribError] = useState('');

  useBackHandler(filter !== 'all', () => {
    setFilter('all');
    return true;
  });

  useBackHandler(showCreateModal, () => {
    setShowCreateModal(false);
    return true;
  });

  useBackHandler(Boolean(fundTarget), () => {
    setFundTarget(null);
    return true;
  });

  const stats = useMemo(() => {
    const active = caixinhas.filter((c) => !c.completed);
    const completed = caixinhas.filter((c) => c.completed);
    const totalRaised = caixinhas.reduce((sum, c) => sum + Number(c.current || 0), 0);
    return {
      activeCount: active.length,
      completedCount: completed.length,
      totalRaised,
    };
  }, [caixinhas]);

  const filteredList = useMemo(() => {
    if (filter === 'active') return caixinhas.filter((c) => !c.completed);
    if (filter === 'completed') return caixinhas.filter((c) => c.completed);
    return caixinhas;
  }, [caixinhas, filter]);

  const openCreateModal = () => {
    setName('');
    setTargetAmount('');
    setDescription('');
    setCreateError('');
    setShowCreateModal(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateError('');
    if (!name.trim()) {
      setCreateError('Dê um nome para a caixinha (ex: Bola Nova).');
      return;
    }
    const parsed = parseCurrencyInput(targetAmount);
    if (Number.isNaN(parsed) || parsed <= 0) {
      setCreateError('Informe uma meta válida maior que zero.');
      return;
    }

    const created = await addCaixinha({
      name: name.trim(),
      target: parsed,
      description: description.trim(),
    });
    if (created) {
      setShowCreateModal(false);
      setFilter('all');
    }
  };

  const openFundModal = (caixinha) => {
    setFundTarget(caixinha);
    setContribAmount('');
    setContribNote('');
    setContribError('');
  };

  const handleAddContribution = async (e) => {
    e.preventDefault();
    setContribError('');
    const parsed = parseCurrencyInput(contribAmount);
    if (Number.isNaN(parsed) || parsed <= 0) {
      setContribError('Informe um valor válido maior que zero.');
      return;
    }

    const result = await addContribution(fundTarget.id, {
      amount: parsed,
      note: contribNote.trim(),
    });

    if (result?.ok) {
      if (result.justCompleted) {
        fireGoalConfetti();
      }
      setFundTarget(null);
    }
  };

  const applyQuickAmount = (val) => {
    setContribAmount(String(val).replace('.', ','));
    setContribError('');
  };

  return (
    <div>
      {/* Header */}
      <div className="section-header">
        <div>
          <h2 className="section-title">
            <Coins size={24} color="#39ff14" /> Vaquinha
          </h2>
          <p className="section-sub">Caixinhas coletivas para bola, coletes e resenha</p>
        </div>

        {isAdmin && (
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
            <Plus size={16} /> Nova Caixinha
          </button>
        )}
      </div>

      {/* Summary Hero Card */}
      {caixinhas.length > 0 && (
        <div
          className="card"
          style={{
            marginBottom: 16,
            padding: '15px 16px',
            background:
              'linear-gradient(135deg, rgba(57, 255, 20, 0.08) 0%, rgba(17, 26, 17, 0.98) 65%)',
            borderColor: 'rgba(57, 255, 20, 0.2)',
          }}
        >
          <div className="row-between">
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                Total arrecadado pelo grupo
              </div>
              <div
                className="font-display"
                style={{ fontSize: 32, fontWeight: 800, color: 'var(--accent-neon)', marginTop: 2 }}
              >
                {formatCurrency(stats.totalRaised)}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="badge badge-neon" style={{ marginBottom: 6 }}>
                {stats.activeCount} {stats.activeCount === 1 ? 'ativa' : 'ativas'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {stats.completedCount} {stats.completedCount === 1 ? 'concluída ✅' : 'concluídas ✅'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter Pills */}
      {caixinhas.length > 0 && (
        <div className="segmented-control">
          <button
            type="button"
            className={`segmented-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Todas <span className="tab-count">{caixinhas.length}</span>
          </button>
          <button
            type="button"
            className={`segmented-btn ${filter === 'active' ? 'active' : ''}`}
            onClick={() => setFilter('active')}
          >
            Ativas <span className="tab-count">{stats.activeCount}</span>
          </button>
          <button
            type="button"
            className={`segmented-btn ${filter === 'completed' ? 'active' : ''}`}
            onClick={() => setFilter('completed')}
          >
            Concluídas <span className="tab-count">{stats.completedCount}</span>
          </button>
        </div>
      )}

      {/* List */}
      {filteredList.length === 0 ? (
        <EmptyState
          variant="vaquinha"
          title={
            caixinhas.length === 0
              ? 'Nenhuma caixinha criada ainda 💰'
              : filter === 'active'
              ? 'Todas as metas foram concluídas! 🎉'
              : 'Nenhuma caixinha concluída ainda'
          }
          description={
            caixinhas.length === 0
              ? isAdmin
                ? 'Crie uma vaquinha para comprar bola nova, coletes ou organizar o churrasco do grupo.'
                : 'Quando o Admin criar uma vaquinha para o grupo, você poderá acompanhar o progresso aqui.'
              : 'Alterne o filtro acima para ver as outras caixinhas do grupo.'
          }
          action={
            caixinhas.length === 0 &&
            isAdmin && (
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                <Plus size={16} /> Criar Primeira Caixinha
              </button>
            )
          }
        />
      ) : (
        <div className="stack">
          {filteredList.map((item) => {
            const pct = item.target > 0 ? Math.min(100, Math.round((item.current / item.target) * 100)) : 0;
            const remaining = Math.max(0, Math.round((item.target - item.current) * 100) / 100);
            const isExpanded = expandedId === item.id;
            const contributions = item.contributions || [];

            return (
              <article
                key={item.id}
                className={`card ${item.completed ? 'card-completed' : 'card-active'}`}
              >
                <div className="row-between" style={{ alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: 23, textTransform: 'uppercase' }}>{item.name}</h3>
                      {item.completed && (
                        <span className="badge badge-neon">
                          <CheckCircle2 size={12} /> Meta atingida ✅
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <p
                        style={{
                          fontSize: 13,
                          color: 'var(--text-secondary)',
                          marginTop: 5,
                          lineHeight: 1.45,
                        }}
                      >
                        {item.description}
                      </p>
                    )}
                  </div>

                  <span
                    className="font-display"
                    style={{
                      fontSize: 24,
                      fontWeight: 800,
                      color: item.completed ? 'var(--accent-neon)' : 'var(--text-primary)',
                      flexShrink: 0,
                    }}
                  >
                    {pct}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div style={{ marginTop: 14 }}>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ transform: `scaleX(${pct / 100})` }}
                    />
                  </div>

                  <div
                    className="row-between"
                    style={{ marginTop: 8, fontSize: 13, flexWrap: 'wrap', gap: 6 }}
                  >
                    <span>
                      <strong style={{ color: 'var(--accent-neon)' }}>
                        {formatCurrency(item.current)}
                      </strong>{' '}
                      <span style={{ color: 'var(--text-secondary)' }}>
                        de {formatCurrency(item.target)}
                      </span>
                    </span>

                    {item.completed ? (
                      <span style={{ color: 'var(--accent-neon)', fontWeight: 700, fontSize: 12 }}>
                        Objetivo completo! 🎉
                      </span>
                    ) : (
                      <span style={{ color: 'var(--accent-amber)', fontWeight: 600, fontSize: 12 }}>
                        Faltam {formatCurrency(remaining)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Contributions Toggle + Admin Actions */}
                <div
                  className="row-between"
                  style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', flexWrap: 'wrap', gap: 8 }}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--text-secondary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    {contributions.length}{' '}
                    {contributions.length === 1 ? 'contribuição' : 'contribuições'}
                    {contributions.length > 0 &&
                      (isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />)}
                  </button>

                  {isAdmin && (
                    <div className="row" style={{ gap: 8 }}>
                      {!item.completed && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => openFundModal(item)}
                        >
                          <Plus size={15} /> Adicionar Valor
                        </button>
                      )}
                      <button
                        type="button"
                        className="close-btn"
                        style={{ width: 34, height: 34 }}
                        onClick={() => deleteCaixinha(item.id)}
                        aria-label={`Excluir caixinha ${item.name}`}
                        title="Excluir caixinha"
                      >
                        <Trash2 size={15} color="#ef4444" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Contribution Log */}
                {isExpanded && contributions.length > 0 && (
                  <div
                    className="stack-sm"
                    style={{
                      marginTop: 12,
                      padding: 12,
                      borderRadius: 12,
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {contributions.map((ctr) => (
                      <div key={ctr.id} className="row-between" style={{ fontSize: 12 }}>
                        <div>
                          <span style={{ fontWeight: 700, color: 'var(--accent-neon)' }}>
                            + {formatCurrency(ctr.amount)}
                          </span>
                          {ctr.note && (
                            <span style={{ color: 'var(--text-secondary)' }}> • {ctr.note}</span>
                          )}
                        </div>
                        <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                          {formatRelativeTime(ctr.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: Nova Caixinha (Admin) */}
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
                <h2 className="modal-title">Nova Caixinha 💰</h2>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  Defina uma meta para acompanhar a arrecadação da galera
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

            {createError && <div className="alert-error">{createError}</div>}

            <form onSubmit={handleCreate}>
              <div className="field">
                <label className="field-label" htmlFor="cx-name">
                  Nome da Caixinha *
                </label>
                <input
                  id="cx-name"
                  type="text"
                  className="input"
                  placeholder="Ex: Bola Nova, Jogo de Coletes, Churrasco..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="cx-target">
                  Valor Meta (R$) *
                </label>
                <input
                  id="cx-target"
                  type="text"
                  inputMode="decimal"
                  className="input"
                  placeholder="Ex: 250,00"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="cx-desc">
                  Descrição <span style={{ color: 'var(--text-muted)' }}>(opcional)</span>
                </label>
                <textarea
                  id="cx-desc"
                  className="textarea"
                  placeholder="Detalhes do item ou objetivo da arrecadação..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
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
                  Criar Caixinha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Registrar Contribuição (Admin) */}
      {fundTarget && (
        <div
          className="modal-backdrop"
          onClick={() => setFundTarget(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Adicionar Contribuição</h2>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  Caixinha: <strong style={{ color: '#fff' }}>{fundTarget.name}</strong>
                </p>
              </div>
              <button
                type="button"
                className="close-btn"
                onClick={() => setFundTarget(null)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <div
              className="alert-neon"
              style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <span className="row" style={{ gap: 6 }}>
                <Target size={15} color="#39ff14" />
                Faltam para a meta:
              </span>
              <strong style={{ color: '#39ff14' }}>
                {formatCurrency(Math.max(0, fundTarget.target - fundTarget.current))}
              </strong>
            </div>

            {contribError && <div className="alert-error">{contribError}</div>}

            <form onSubmit={handleAddContribution}>
              <label className="field-label">Valores rápidos</label>
              <div className="quick-amount-grid">
                {[10, 20, 50, Math.max(5, Math.round((fundTarget.target - fundTarget.current) * 100) / 100)].map(
                  (preset, idx) => (
                    <button
                      key={`${preset}-${idx}`}
                      type="button"
                      className="quick-amount-btn"
                      onClick={() => applyQuickAmount(preset)}
                    >
                      {idx === 3 ? 'Fechar' : `+R$ ${preset}`}
                    </button>
                  )
                )}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="contrib-amount">
                  Valor recebido (R$) *
                </label>
                <input
                  id="contrib-amount"
                  type="text"
                  inputMode="decimal"
                  className="input"
                  placeholder="Ex: 30,00"
                  value={contribAmount}
                  onChange={(e) => setContribAmount(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="contrib-note">
                  Quem contribuiu / Observação{' '}
                  <span style={{ color: 'var(--text-muted)' }}>(opcional)</span>
                </label>
                <input
                  id="contrib-note"
                  type="text"
                  className="input"
                  placeholder="Ex: Pix do Lucas, rateio de quinta..."
                  value={contribNote}
                  onChange={(e) => setContribNote(e.target.value)}
                />
              </div>

              <div className="input-row" style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setFundTarget(null)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  <Sparkles size={16} /> Registrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(VaquinhaList);
