import React from 'react';

const ILLUSTRATIONS = {
  soccer: (
    <svg width="108" height="88" viewBox="0 0 108 88" fill="none" aria-hidden="true">
      <ellipse cx="54" cy="76" rx="38" ry="7" fill="#39ff14" fillOpacity="0.1" />
      <rect x="14" y="18" width="80" height="50" rx="10" fill="#0d160d" stroke="#223722" strokeWidth="2" />
      <line x1="54" y1="18" x2="54" y2="68" stroke="#223722" strokeWidth="2" strokeDasharray="4 4" />
      <circle cx="54" cy="43" r="10" stroke="#223722" strokeWidth="2" />
      <circle cx="54" cy="43" r="18" fill="#111a11" stroke="#39ff14" strokeWidth="2.5" />
      <polygon points="54,32 61,38 58.5,47 49.5,47 47,38" fill="#39ff14" />
      <path d="M54 25v7M69 36l-8 2M65 55l-6.5-8M43 55l6.5-8M39 36l8 2" stroke="#39ff14" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  history: (
    <svg width="108" height="88" viewBox="0 0 108 88" fill="none" aria-hidden="true">
      <ellipse cx="54" cy="76" rx="34" ry="6" fill="#39ff14" fillOpacity="0.08" />
      <circle cx="54" cy="42" r="24" fill="#0e170e" stroke="#263d26" strokeWidth="2.5" />
      <path d="M54 27v16l10 6" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M31 32l-4 7 8 1" stroke="#39ff14" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  vaquinha: (
    <svg width="108" height="88" viewBox="0 0 108 88" fill="none" aria-hidden="true">
      <ellipse cx="54" cy="76" rx="34" ry="6" fill="#f59e0b" fillOpacity="0.1" />
      <circle cx="44" cy="48" r="18" fill="#142114" stroke="#f59e0b" strokeWidth="2.5" />
      <text x="44" y="54" textAnchor="middle" fill="#f59e0b" fontSize="18" fontWeight="800" fontFamily="sans-serif">R$</text>
      <circle cx="68" cy="36" r="15" fill="#111a11" stroke="#39ff14" strokeWidth="2.5" />
      <path d="M68 29v14M61 36h14" stroke="#39ff14" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  ),
  payments: (
    <svg width="108" height="88" viewBox="0 0 108 88" fill="none" aria-hidden="true">
      <ellipse cx="54" cy="77" rx="32" ry="6" fill="#39ff14" fillOpacity="0.09" />
      <path d="M32 16h44v54l-6-4-6 4-5-4-5 4-5-4-5 4-6-4-6 4V16z" fill="#111a11" stroke="#284228" strokeWidth="2.2" />
      <line x1="42" y1="30" x2="66" y2="30" stroke="#39ff14" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="42" y1="40" x2="60" y2="40" stroke="#6c826c" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="42" y1="50" x2="54" y2="50" stroke="#6c826c" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="67" cy="54" r="11" fill="#0a0f0a" stroke="#f59e0b" strokeWidth="2.2" />
      <path d="M63 54l3 3 5-6" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  notifications: (
    <svg width="96" height="80" viewBox="0 0 96 80" fill="none" aria-hidden="true">
      <ellipse cx="48" cy="68" rx="28" ry="5" fill="#39ff14" fillOpacity="0.09" />
      <path d="M48 16c-11 0-18 8-18 19v12l-5 6h46l-5-6V35c0-11-7-19-18-19z" fill="#111a11" stroke="#39ff14" strokeWidth="2.2" />
      <path d="M42 56a6 6 0 0012 0" stroke="#39ff14" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  ),
};

const EmptyState = ({ variant = 'soccer', title, description, action }) => {
  return (
    <div className="empty-state">
      <div>{ILLUSTRATIONS[variant] || ILLUSTRATIONS.soccer}</div>
      <div>
        <h3 className="empty-state-title">{title}</h3>
        {description && <p className="empty-state-desc" style={{ marginTop: 6 }}>{description}</p>}
      </div>
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
};

export default React.memo(EmptyState);
