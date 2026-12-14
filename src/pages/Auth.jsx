import React, { useState } from 'react';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Ticket,
  ArrowRight,
  Loader2,
  CheckCircle2,
  Cloud,
} from 'lucide-react';
import { useAppContext } from '../context/AppContextObject';
import { useBackHandler } from '../context/backHooks';

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.94H1.3v3.09A12 12 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.61H1.3a12 12 0 0 0 0 10.78l4-3.09Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.61l4 3.09c.94-2.83 3.58-4.95 6.7-4.95Z"
    />
  </svg>
);

const Auth = () => {
  const { pendingInviteCode, signInWithGoogle, signUpWithEmail, loginWithCredentials } =
    useAppContext();

  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useBackHandler(mode === 'signup', () => {
    setMode('login');
    setError('');
    setInfoMessage('');
    return true;
  });

  const handleGoogle = async () => {
    setError('');
    setInfoMessage('');
    setGoogleLoading(true);
    try {
      const res = await signInWithGoogle();
      if (!res.ok && res.error) {
        setError(res.error);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await loginWithCredentials({ email, password });
        if (!res.ok) setError(res.error);
      } else {
        const res = await signUpWithEmail({ name, email, password });
        if (!res.ok) {
          setError(res.error);
        } else if (res.needsEmailConfirmation) {
          setInfoMessage(res.message);
          setMode('login');
        }
      }
    } finally {
      setSubmitting(false);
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
            boxShadow: '0 0 30px rgba(57, 255, 20, 0.2)',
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
          Agenda, presença, vaquinha e pagamentos sincronizados em tempo real.
        </p>
      </div>

      {/* Pending Invite Banner */}
      {pendingInviteCode && (
        <div
          className="alert-neon"
          style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}
        >
          <Ticket size={20} color="#39ff14" style={{ flexShrink: 0 }} />
          <div>
            <strong>Convite detectado!</strong> Entre com Google ou crie sua conta para usar o
            código <strong style={{ color: 'var(--accent-neon)' }}>{pendingInviteCode}</strong>.
          </div>
        </div>
      )}

      {/* Main Auth Card */}
      <div className="card card-active">
        {/* Primary Google Sign-In */}
        <button
          type="button"
          className="btn-google"
          onClick={handleGoogle}
          disabled={googleLoading || submitting}
        >
          {googleLoading ? <Loader2 size={19} className="spin" /> : <GoogleIcon />}
          <span>{googleLoading ? 'Abrindo Google...' : 'Continuar com Google'}</span>
        </button>

        <div className="auth-divider">
          <span>ou use seu e-mail</span>
        </div>

        {/* Mode Switch */}
        <div className="segmented-control" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={`segmented-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Entrar
          </button>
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
        </div>

        {error && <div className="alert-error">{error}</div>}
        {infoMessage && (
          <div className="alert-neon" style={{ marginBottom: 14, display: 'flex', gap: 8 }}>
            <CheckCircle2 size={18} color="#39ff14" style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{infoMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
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
              Senha{' '}
              {mode === 'signup' && (
                <span style={{ color: 'var(--text-muted)' }}>(mín. 6 caracteres)</span>
              )}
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

          <button
            type="submit"
            className="btn btn-primary btn-full"
            style={{ marginTop: 6 }}
            disabled={submitting || googleLoading}
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="spin" /> Aguarde...
              </>
            ) : mode === 'login' ? (
              <>
                Entrar <ArrowRight size={18} />
              </>
            ) : (
              <>
                Criar Conta <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Sync Info Footer */}
      <div
        style={{
          marginTop: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          fontSize: 12,
          color: 'var(--text-muted)',
        }}
      >
        <Cloud size={14} color="#39ff14" />
        <span>Sincronizado na nuvem entre Android, iOS e Web</span>
      </div>
    </div>
  );
};

export default Auth;
