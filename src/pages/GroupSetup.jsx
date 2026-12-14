import React, { useState, useEffect } from 'react';
import {
  Shield,
  Users,
  Trophy,
  Ticket,
  CheckCircle2,
  ArrowRight,
  LogOut,
  User,
  Loader2,
} from 'lucide-react';
import { useAppContext } from '../context/AppContextObject';
import { useBackHandler } from '../context/backHooks';
import { POSITIONS } from '../utils/formatters';
import Avatar from '../components/Avatar';

const GroupSetup = () => {
  const {
    authUser,
    currentUser,
    pendingInviteCode,
    findGroupByCode,
    createGroup,
    joinGroup,
    logout,
  } = useAppContext();

  const hasInvite = Boolean(pendingInviteCode);
  const [flow, setFlow] = useState(hasInvite ? 'join' : 'create');
  const [userName, setUserName] = useState(
    currentUser?.name ||
      authUser?.user_metadata?.full_name ||
      authUser?.user_metadata?.name ||
      ''
  );
  const [groupName, setGroupName] = useState('Pelada FC');
  const [groupCode, setGroupCode] = useState(pendingInviteCode || '');
  const [position, setPosition] = useState(currentUser?.position || '');
  const [foundGroup, setFoundGroup] = useState(null);
  const [checkingCode, setCheckingCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useBackHandler(flow === 'join' && !hasInvite, () => {
    setFlow('create');
    setError('');
    return true;
  });

  useEffect(() => {
    if (pendingInviteCode) {
      setFlow('join');
      setGroupCode(pendingInviteCode);
    }
  }, [pendingInviteCode]);

  // Debounced live group lookup via Supabase RPC
  useEffect(() => {
    const clean = groupCode.trim().toUpperCase();
    if (flow !== 'join' || clean.length < 4) {
      setFoundGroup(null);
      setCheckingCode(false);
      return undefined;
    }

    let cancelled = false;
    setCheckingCode(true);
    const timer = setTimeout(async () => {
      const grp = await findGroupByCode(clean);
      if (!cancelled) {
        setFoundGroup(grp);
        setCheckingCode(false);
      }
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [groupCode, flow, findGroupByCode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const result =
        flow === 'create'
          ? await createGroup({
              groupName,
              userName,
              position,
              photo: currentUser?.photo || authUser?.user_metadata?.avatar_url || '',
            })
          : await joinGroup({
              groupCode,
              userName,
              position,
              photo: currentUser?.photo || authUser?.user_metadata?.avatar_url || '',
            });

      if (!result.ok) {
        setError(result.error || 'Não foi possível concluir. Tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const previewUser = {
    name: userName || authUser?.email || 'Jogador',
    photo: currentUser?.photo || authUser?.user_metadata?.avatar_url || authUser?.user_metadata?.picture || '',
    position,
  };

  return (
    <div className="app-shell auth-shell">
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div style={{ display: 'inline-block', marginBottom: 10 }}>
          <Avatar user={previewUser} size={74} highlight />
        </div>
        <h1 style={{ fontSize: 34, fontWeight: 800, textTransform: 'uppercase' }}>
          Bem-vindo, <span style={{ color: 'var(--accent-neon)' }}>{(userName || 'Craque').split(' ')[0]}</span>!
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
          Escolha se deseja criar uma nova pelada ou entrar no grupo da galera.
        </p>
      </div>

      <div className="card card-active">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 10,
            marginBottom: 18,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setFlow('create');
              setError('');
            }}
            style={{
              padding: '12px 10px',
              borderRadius: 14,
              textAlign: 'left',
              border: `1.5px solid ${
                flow === 'create' ? 'var(--accent-neon)' : 'var(--border-subtle)'
              }`,
              background:
                flow === 'create' ? 'rgba(57, 255, 20, 0.09)' : 'var(--bg-input)',
            }}
          >
            <div className="row" style={{ gap: 6, marginBottom: 4 }}>
              <Shield size={16} color={flow === 'create' ? '#39ff14' : '#9bb19b'} />
              <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>Criar grupo</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.3 }}>
              Você cria a pelada e vira <strong style={{ color: '#39ff14' }}>Admin</strong>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setFlow('join');
              setError('');
            }}
            style={{
              padding: '12px 10px',
              borderRadius: 14,
              textAlign: 'left',
              border: `1.5px solid ${
                flow === 'join' ? 'var(--accent-amber)' : 'var(--border-subtle)'
              }`,
              background:
                flow === 'join' ? 'rgba(245, 158, 11, 0.1)' : 'var(--bg-input)',
            }}
          >
            <div className="row" style={{ gap: 6, marginBottom: 4 }}>
              <Users size={16} color={flow === 'join' ? '#f59e0b' : '#9bb19b'} />
              <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>Entrar no grupo</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.3 }}>
              Use o código do grupo como <strong style={{ color: '#f59e0b' }}>Membro</strong>
            </div>
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {flow === 'create' ? (
            <div className="field">
              <label className="field-label" htmlFor="setup-group-name">
                Nome do Grupo
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Trophy size={16} />
                </span>
                <input
                  id="setup-group-name"
                  type="text"
                  className="input"
                  placeholder="Ex: Pelada FC, Quinta dos Amigos..."
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  maxLength={36}
                  required
                />
              </div>
            </div>
          ) : (
            <div className="field">
              <label className="field-label" htmlFor="setup-group-code">
                Código do Grupo
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Ticket size={16} />
                </span>
                <input
                  id="setup-group-code"
                  type="text"
                  className="input"
                  placeholder="Ex: PFC7X92"
                  value={groupCode}
                  onChange={(e) => setGroupCode(e.target.value.toUpperCase())}
                  style={{ textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}
                  required
                />
              </div>
              {groupCode.trim().length >= 4 && (
                <div style={{ marginTop: 6, fontSize: 12 }}>
                  {checkingCode ? (
                    <span style={{ color: 'var(--text-secondary)' }}>Buscando grupo...</span>
                  ) : foundGroup ? (
                    <span
                      style={{
                        color: 'var(--accent-neon)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontWeight: 600,
                      }}
                    >
                      <CheckCircle2 size={14} /> Grupo encontrado: {foundGroup.name}
                    </span>
                  ) : (
                    <span style={{ color: 'var(--accent-amber)' }}>
                      Código não encontrado. Peça o código atualizado ao Admin do grupo.
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="field">
            <label className="field-label" htmlFor="setup-user-name">
              Seu Nome no Grupo
            </label>
            <div className="input-with-icon">
              <span className="input-icon-left">
                <User size={16} />
              </span>
              <input
                id="setup-user-name"
                type="text"
                className="input"
                placeholder="Como a galera te chama"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="field">
            <label className="field-label">
              Posição Favorita <span style={{ color: 'var(--text-muted)' }}>(opcional)</span>
            </label>
            <div className="position-grid">
              {POSITIONS.map((pos) => (
                <button
                  key={pos}
                  type="button"
                  className={`position-chip ${position === pos ? 'selected' : ''}`}
                  onClick={() => setPosition((prev) => (prev === pos ? '' : pos))}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            style={{ marginTop: 8 }}
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="spin" /> Salvando...
              </>
            ) : flow === 'create' ? (
              <>
                Criar Grupo e Entrar <ArrowRight size={18} />
              </>
            ) : (
              <>
                Entrar no Grupo <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>
      </div>

      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ marginTop: 14, alignSelf: 'center' }}
        onClick={logout}
      >
        <LogOut size={15} /> Trocar de conta ({authUser?.email})
      </button>
    </div>
  );
};

export default React.memo(GroupSetup);
