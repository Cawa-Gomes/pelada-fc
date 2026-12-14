import React, { useState, useMemo } from 'react';
import {
  Mail,
  Lock,
  User,
  Shield,
  Users,
  Eye,
  EyeOff,
  Ticket,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Trophy,
} from 'lucide-react';
import { useAppContext } from '../context/AppContextObject';
import { useBackHandler } from '../context/backHooks';
import { POSITIONS } from '../utils/formatters';

const Auth = () => {
  const {
    inviteCodeFromUrl,
    findGroupByCode,
    registerAndCreateGroup,
    registerAndJoinGroup,
    loginWithCredentials,
    loginDemo,
  } = useAppContext();

  const hasInvite = Boolean(inviteCodeFromUrl);

  // 'login' | 'signup'
  const [mode, setMode] = useState(hasInvite ? 'signup' : 'signup');
  // 'create' | 'join'
  const [signupFlow, setSignupFlow] = useState(hasInvite ? 'join' : 'create');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [groupName, setGroupName] = useState('Pelada FC');
  const [groupCode, setGroupCode] = useState(inviteCodeFromUrl || '');
  const [position, setPosition] = useState('');
  const [error, setError] = useState('');

  useBackHandler(mode === 'login', () => {
    setMode('signup');
    setError('');
    return true;
  });

  useBackHandler(mode === 'signup' && signupFlow === 'join' && !hasInvite, () => {
    setSignupFlow('create');
    setError('');
    return true;
  });

  const invitedGroup = useMemo(() => {
    if (!groupCode.trim()) return null;
    return findGroupByCode(groupCode);
  }, [groupCode, findGroupByCode]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'login') {
      const res = loginWithCredentials({ email, password });
      if (!res.ok) setError(res.error);
      return;
    }

    if (signupFlow === 'create') {
      const res = registerAndCreateGroup({
        name,
        email,
        password,
        groupName,
        position,
      });
      if (!res.ok) setError(res.error);
    } else {
      const res = registerAndJoinGroup({
        name,
        email,
        password,
        groupCode,
        position,
      });
      if (!res.ok) setError(res.error);
    }
  };

  return (
    <div className="app-shell auth-shell">
      {/* Hero Brand */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div
          style={{
            width: 68,
            height: 68,
            margin: '0 auto 14px',
            borderRadius: 20,
            background: 'linear-gradient(145deg, rgba(57, 255, 20, 0.24), rgba(17, 26, 17, 0.95))',
            border: '1.5px solid rgba(57, 255, 20, 0.45)',
            boxShadow: '0 0 36px rgba(57, 255, 20, 0.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width="38" height="38" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <circle cx="32" cy="32" r="24" stroke="#39ff14" strokeWidth="3.5" fill="#0a0f0a" />
            <polygon points="32,17 42,25 38,37 26,37 22,25" fill="#39ff14" />
            <path
              d="M32 8v9M54 22l-12 3M48 50l-10-13M16 50l10-13M10 22l12 3"
              stroke="#39ff14"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <h1
          style={{
            fontSize: 44,
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: '#fff',
          }}
        >
          PELADA <span style={{ color: 'var(--accent-neon)' }}>FC</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
          Agenda, presença, vaquinha e pagamentos do seu futebol em um só lugar.
        </p>
      </div>

      {/* Invite Banner when arriving via share link */}
      {hasInvite && (
        <div
          className={invitedGroup ? 'alert-neon' : 'alert-amber'}
          style={{
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Ticket size={20} style={{ flexShrink: 0, color: invitedGroup ? '#39ff14' : '#f59e0b' }} />
          <div>
            {invitedGroup ? (
              <>
                <strong>Convite recebido!</strong> Crie sua conta abaixo para entrar em{' '}
                <strong style={{ color: 'var(--accent-neon)' }}>{invitedGroup.name}</strong>.
              </>
            ) : (
              <>
                Código de convite <strong>{inviteCodeFromUrl}</strong> informado, mas o grupo não foi
                encontrado neste navegador.
              </>
            )}
          </div>
        </div>
      )}

      {/* Main Auth Card */}
      <div className="card card-active">
        {/* Top Mode Switch: Cadastro vs Login */}
        <div className="segmented-control" style={{ marginBottom: 18 }}>
          <button
            type="button"
            className={`segmented-btn ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => {
              setMode('signup');
              setError('');
            }}
          >
            Criar conta
          </button>
          <button
            type="button"
            className={`segmented-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Já tenho conta
          </button>
        </div>

        {mode === 'signup' && (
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
                setSignupFlow('create');
                setError('');
              }}
              style={{
                padding: '12px 10px',
                borderRadius: 14,
                textAlign: 'left',
                border: `1.5px solid ${
                  signupFlow === 'create' ? 'var(--accent-neon)' : 'var(--border-subtle)'
                }`,
                background:
                  signupFlow === 'create' ? 'rgba(57, 255, 20, 0.09)' : 'var(--bg-input)',
              }}
            >
              <div className="row" style={{ gap: 6, marginBottom: 4 }}>
                <Shield
                  size={16}
                  color={signupFlow === 'create' ? '#39ff14' : '#9bb19b'}
                />
                <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>Criar grupo</span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.3 }}>
                Você cria a pelada e vira <strong style={{ color: '#39ff14' }}>Admin</strong>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSignupFlow('join');
                setError('');
              }}
              style={{
                padding: '12px 10px',
                borderRadius: 14,
                textAlign: 'left',
                border: `1.5px solid ${
                  signupFlow === 'join' ? 'var(--accent-amber)' : 'var(--border-subtle)'
                }`,
                background:
                  signupFlow === 'join' ? 'rgba(245, 158, 11, 0.1)' : 'var(--bg-input)',
              }}
            >
              <div className="row" style={{ gap: 6, marginBottom: 4 }}>
                <Users
                  size={16}
                  color={signupFlow === 'join' ? '#f59e0b' : '#9bb19b'}
                />
                <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>Entrar no grupo</span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.3 }}>
                Use um código ou link como <strong style={{ color: '#f59e0b' }}>Membro</strong>
              </div>
            </button>
          </div>
        )}

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && signupFlow === 'create' && (
            <div className="field">
              <label className="field-label" htmlFor="auth-group-name">
                Nome do Grupo
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Trophy size={16} />
                </span>
                <input
                  id="auth-group-name"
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
          )}

          {mode === 'signup' && signupFlow === 'join' && (
            <div className="field">
              <label className="field-label" htmlFor="auth-group-code">
                Código do Grupo
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Ticket size={16} />
                </span>
                <input
                  id="auth-group-code"
                  type="text"
                  className="input"
                  placeholder="Ex: PELADA26"
                  value={groupCode}
                  onChange={(e) => setGroupCode(e.target.value.toUpperCase())}
                  style={{ textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}
                  required
                />
              </div>
              {groupCode.trim().length >= 3 && (
                <div style={{ marginTop: 6, fontSize: 12 }}>
                  {invitedGroup ? (
                    <span
                      style={{
                        color: 'var(--accent-neon)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontWeight: 600,
                      }}
                    >
                      <CheckCircle2 size={14} /> Grupo encontrado: {invitedGroup.name}
                    </span>
                  ) : (
                    <span style={{ color: 'var(--accent-amber)' }}>
                      Código não encontrado ainda. Dica: use <strong>PELADA26</strong> para o grupo
                      demo.
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {mode === 'signup' && (
            <div className="field">
              <label className="field-label" htmlFor="auth-name">
                Seu Nome
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <User size={16} />
                </span>
                <input
                  id="auth-name"
                  type="text"
                  className="input"
                  placeholder="Como a galera te chama"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            </div>
          )}

          <div className="field">
            <label className="field-label" htmlFor="auth-email">
              E-mail
            </label>
            <div className="input-with-icon">
              <span className="input-icon-left">
                <Mail size={16} />
              </span>
              <input
                id="auth-email"
                type="email"
                className="input"
                placeholder="seuemail@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="auth-password">
              Senha {mode === 'signup' && <span style={{ color: 'var(--text-muted)' }}>(mín. 6 caracteres)</span>}
            </label>
            <div className="input-with-icon">
              <span className="input-icon-left">
                <Lock size={16} />
              </span>
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                style={{ paddingRight: 42 }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
              />
              <button
                type="button"
                className="input-icon-right"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {mode === 'signup' && (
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
          )}

          <button
            type="submit"
            className="btn btn-primary btn-full"
            style={{ marginTop: 8 }}
          >
            {mode === 'login'
              ? 'Entrar no Grupo'
              : signupFlow === 'create'
              ? 'Criar Grupo e Começar'
              : 'Entrar no Grupo'}
            <ArrowRight size={18} />
          </button>
        </form>
      </div>

      {/* Quick Demo Access */}
      <div
        className="card"
        style={{
          marginTop: 16,
          padding: 16,
          background: 'rgba(17, 26, 17, 0.72)',
        }}
      >
        <div className="row" style={{ gap: 8, marginBottom: 8 }}>
          <Sparkles size={16} color="#f59e0b" />
          <span
            className="font-display"
            style={{ fontSize: 17, fontWeight: 700, textTransform: 'uppercase' }}
          >
            Acesso Rápido (Grupo Demo: Pelada FC)
          </span>
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
          Quer explorar imediatamente com jogos, vaquinhas e jogadores cadastrados? Entre no grupo
          demo (código <strong style={{ color: '#fff' }}>PELADA26</strong>):
        </p>
        <div className="input-row">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => loginDemo('admin')}
          >
            <Shield size={15} /> Entrar como Admin
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => loginDemo('member')}
          >
            <Users size={15} /> Entrar como Membro
          </button>
        </div>
      </div>
    </div>
  );
};

export default Auth;
