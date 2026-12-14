import React, { useState, useRef, useMemo } from 'react';
import {
  Camera,
  Shield,
  LogOut,
  Copy,
  Check,
  Share2,
  Edit3,
  Users,
  Trash2,
  Mail,
  Trophy,
  Save,
  X,
} from 'lucide-react';
import { useAppContext } from '../context/AppContextObject';
import { useBackHandler } from '../context/backHooks';
import { POSITIONS, POSITION_META } from '../utils/formatters';
import { compressProfileImage } from '../utils/image';
import { buildInviteUrl } from '../utils/storage';
import Avatar from '../components/Avatar';

const Profile = () => {
  const {
    currentUser,
    currentGroup,
    groupMembers,
    games,
    updateProfile,
    updateGroupName,
    logout,
    showToast,
  } = useAppContext();

  const isAdmin = currentUser?.role === 'admin';
  const fileInputRef = useRef(null);

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(currentUser?.name || '');
  const [position, setPosition] = useState(currentUser?.position || '');
  const [photo, setPhoto] = useState(currentUser?.photo || '');
  const [photoError, setPhotoError] = useState('');

  const [editingGroupName, setEditingGroupName] = useState(false);
  const [groupNameDraft, setGroupNameDraft] = useState(currentGroup?.name || 'Pelada FC');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useBackHandler(editingGroupName, () => {
    setEditingGroupName(false);
    return true;
  });

  useBackHandler(isEditing, () => {
    setIsEditing(false);
    return true;
  });

  const inviteUrl = useMemo(
    () => buildInviteUrl(currentGroup?.code || ''),
    [currentGroup?.code]
  );

  const playerStats = useMemo(() => {
    let confirmed = 0;
    let paid = 0;
    games.forEach((g) => {
      const resp = g.responses?.[currentUser?.id];
      if (resp?.status === 'vou') {
        confirmed += 1;
        if (resp.paid) paid += 1;
      }
    });
    return { totalGames: games.length, confirmed, paid };
  }, [games, currentUser?.id]);

  const startEditing = () => {
    setName(currentUser.name);
    setPosition(currentUser.position || '');
    setPhoto(currentUser.photo || '');
    setPhotoError('');
    setIsEditing(true);
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    try {
      const compressed = await compressProfileImage(file, 256);
      setPhoto(compressed);
      if (!isEditing) {
        updateProfile({ name: currentUser.name, position: currentUser.position, photo: compressed });
      }
    } catch (err) {
      setPhotoError(err.message || 'Erro ao carregar imagem.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateProfile({
      name: name.trim(),
      position,
      photo,
    });
    setIsEditing(false);
  };

  const copyToClipboard = async (text, kind) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const temp = document.createElement('textarea');
        temp.value = text;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      if (kind === 'code') {
        setCopiedCode(true);
        showToast('Código do grupo copiado!', 'success');
        setTimeout(() => setCopiedCode(false), 2000);
      } else {
        setCopiedLink(true);
        showToast('Link de convite copiado!', 'success');
        setTimeout(() => setCopiedLink(false), 2000);
      }
    } catch {
      showToast('Não foi possível copiar automaticamente.', 'amber');
    }
  };

  const handleSaveGroupName = (e) => {
    e.preventDefault();
    if (!groupNameDraft.trim()) return;
    updateGroupName(groupNameDraft.trim());
    setEditingGroupName(false);
  };

  const posMeta = currentUser?.position ? POSITION_META[currentUser.position] : null;

  return (
    <div className="stack">
      {/* Hidden file input for profile photo */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handlePhotoChange}
      />

      {/* Profile Hero Card */}
      <section className="card card-active" style={{ textAlign: 'center', padding: '24px 18px' }}>
        <div style={{ position: 'relative', display: 'inline-block', marginBottom: 14 }}>
          <Avatar
            user={isEditing ? { ...currentUser, name, position, photo } : currentUser}
            size={96}
            highlight
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{
              position: 'absolute',
              bottom: 0,
              right: -2,
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: 'var(--accent-neon)',
              color: '#050c05',
              border: '3px solid var(--bg-surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(57, 255, 20, 0.4)',
            }}
            aria-label="Alterar foto de perfil"
            title="Alterar foto de perfil"
          >
            <Camera size={16} />
          </button>
        </div>

        {photoError && <div className="alert-error">{photoError}</div>}

        {isEditing ? (
          <form onSubmit={handleSaveProfile} style={{ textAlign: 'left', marginTop: 8 }}>
            <div className="field">
              <label className="field-label" htmlFor="profile-name">
                Nome do Jogador
              </label>
              <input
                id="profile-name"
                type="text"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label">Posição Favorita</label>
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

            {photo && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ marginBottom: 14, color: '#fca5a5' }}
                onClick={() => setPhoto('')}
              >
                <Trash2 size={14} /> Remover foto atual
              </button>
            )}

            <div className="input-row">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setIsEditing(false)}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                <Save size={16} /> Salvar
              </button>
            </div>
          </form>
        ) : (
          <>
            <h2 style={{ fontSize: 30, textTransform: 'uppercase' }}>{currentUser.name}</h2>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                color: 'var(--text-secondary)',
                marginTop: 4,
              }}
            >
              <Mail size={13} /> {currentUser.email}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                flexWrap: 'wrap',
                gap: 8,
                marginTop: 12,
                marginBottom: 18,
              }}
            >
              <span
                className="badge"
                style={{
                  background: posMeta?.bg || 'rgba(255,255,255,0.06)',
                  color: posMeta?.color || 'var(--text-secondary)',
                  border: `1px solid ${posMeta?.border || 'var(--border-subtle)'}`,
                }}
              >
                ⚽ {currentUser.position || 'Posição não definida'}
              </span>

              <span className={`badge ${isAdmin ? 'badge-neon' : 'badge-muted'}`}>
                <Shield size={12} /> {isAdmin ? 'Admin' : 'Membro'}
              </span>
            </div>

            {/* Personal Quick Stats */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 8,
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  padding: '10px 8px',
                  borderRadius: 12,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="font-display" style={{ fontSize: 26, fontWeight: 800, color: '#fff' }}>
                  {playerStats.confirmed}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Confirmados</div>
              </div>

              <div
                style={{
                  padding: '10px 8px',
                  borderRadius: 12,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div
                  className="font-display"
                  style={{ fontSize: 26, fontWeight: 800, color: 'var(--accent-neon)' }}
                >
                  {playerStats.paid}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Jogos pagos</div>
              </div>

              <div
                style={{
                  padding: '10px 8px',
                  borderRadius: 12,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div
                  className="font-display"
                  style={{ fontSize: 26, fontWeight: 800, color: 'var(--accent-amber)' }}
                >
                  {groupMembers.length}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>No elenco</div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-outline btn-full btn-sm"
              onClick={startEditing}
            >
              <Edit3 size={15} /> Editar Perfil
            </button>
          </>
        )}
      </section>

      {/* Group & Invite Card */}
      <section className="card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div className="row" style={{ gap: 8 }}>
            <Trophy size={19} color="#39ff14" />
            <h3 style={{ fontSize: 21, textTransform: 'uppercase' }}>Grupo e Convite</h3>
          </div>
          {isAdmin && !editingGroupName && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={() => {
                setGroupNameDraft(currentGroup.name);
                setEditingGroupName(true);
              }}
            >
              <Edit3 size={13} /> Renomear
            </button>
          )}
        </div>

        {editingGroupName ? (
          <form onSubmit={handleSaveGroupName} className="row" style={{ marginBottom: 14 }}>
            <input
              type="text"
              className="input"
              value={groupNameDraft}
              onChange={(e) => setGroupNameDraft(e.target.value)}
              maxLength={36}
              required
            />
            <button type="submit" className="btn btn-primary btn-sm" style={{ flexShrink: 0 }}>
              <Check size={16} />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ flexShrink: 0 }}
              onClick={() => setEditingGroupName(false)}
            >
              <X size={16} />
            </button>
          </form>
        ) : (
          <div
            style={{
              fontSize: 14,
              color: 'var(--text-secondary)',
              marginBottom: 14,
            }}
          >
            Compartilhe o código ou link abaixo para novos jogadores entrarem em{' '}
            <strong style={{ color: '#fff' }}>{currentGroup?.name}</strong>:
          </div>
        )}

        {/* Group Code Box */}
        <div
          className="row-between"
          style={{
            padding: '12px 14px',
            borderRadius: 14,
            background: 'var(--bg-input)',
            border: '1px solid var(--accent-neon-border)',
            marginBottom: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Código do Grupo
            </div>
            <div
              className="font-display"
              style={{
                fontSize: 28,
                fontWeight: 800,
                letterSpacing: '0.12em',
                color: 'var(--accent-neon)',
              }}
            >
              {currentGroup?.code}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => copyToClipboard(currentGroup?.code || '', 'code')}
          >
            {copiedCode ? <Check size={15} /> : <Copy size={15} />}
            {copiedCode ? 'Copiado' : 'Copiar'}
          </button>
        </div>

        {/* Invite Link Button */}
        <button
          type="button"
          className="btn btn-ghost btn-full btn-sm"
          onClick={() => copyToClipboard(inviteUrl, 'link')}
        >
          {copiedLink ? <Check size={15} color="#39ff14" /> : <Share2 size={15} color="#39ff14" />}
          {copiedLink ? 'Link de convite copiado!' : 'Copiar link de convite'}
        </button>
      </section>

      {/* Group Roster */}
      <section className="card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div className="row" style={{ gap: 8 }}>
            <Users size={19} color="#39ff14" />
            <h3 style={{ fontSize: 21, textTransform: 'uppercase' }}>
              Elenco ({groupMembers.length})
            </h3>
          </div>
        </div>

        <div className="stack-sm">
          {groupMembers.map((member) => {
            const meta = member.position ? POSITION_META[member.position] : null;
            return (
              <div
                key={member.id}
                className="row-between"
                style={{
                  padding: '9px 11px',
                  borderRadius: 12,
                  background: 'var(--bg-input)',
                  border: `1px solid ${
                    member.id === currentUser.id
                      ? 'rgba(57, 255, 20, 0.25)'
                      : 'var(--border-subtle)'
                  }`,
                }}
              >
                <div className="row" style={{ minWidth: 0 }}>
                  <Avatar user={member} size={34} highlight={member.id === currentUser.id} />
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
                      {member.name}{' '}
                      {member.id === currentUser.id && (
                        <span style={{ color: 'var(--accent-neon)', fontSize: 12 }}>(Você)</span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: meta?.color || 'var(--text-muted)' }}>
                      {member.position || 'Sem posição definida'}
                    </div>
                  </div>
                </div>

                <span className={`badge ${member.role === 'admin' ? 'badge-neon' : 'badge-muted'}`}>
                  {member.role === 'admin' ? 'Admin' : 'Membro'}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Logout */}
      <button
        type="button"
        className="btn btn-danger-outline btn-full"
        onClick={logout}
      >
        <LogOut size={17} /> Sair da Conta
      </button>
    </div>
  );
};

export default React.memo(Profile);
