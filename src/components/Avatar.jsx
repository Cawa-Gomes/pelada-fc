import React from 'react';
import { getInitials, POSITION_META } from '../utils/formatters';

const Avatar = ({ user, size = 38, highlight = false, muted = false }) => {
  const posMeta = user?.position ? POSITION_META[user.position] : null;
  const borderColor = muted
    ? 'rgba(163, 184, 163, 0.2)'
    : highlight
    ? '#39ff14'
    : posMeta?.border || 'rgba(57, 255, 20, 0.28)';

  const textColor = muted ? '#8ca08c' : posMeta?.color || '#39ff14';

  return (
    <div
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(11, Math.round(size * 0.36)),
        borderColor,
        color: textColor,
        opacity: muted ? 0.72 : 1,
        boxShadow: highlight ? '0 0 14px rgba(57, 255, 20, 0.32)' : undefined,
      }}
      title={user?.name || 'Jogador'}
    >
      {user?.photo ? (
        <img src={user.photo} alt={user.name || 'Foto de perfil'} />
      ) : (
        <span>{getInitials(user?.name)}</span>
      )}
    </div>
  );
};

export default React.memo(Avatar);
