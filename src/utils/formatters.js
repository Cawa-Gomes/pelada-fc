export const POSITIONS = [
  'Goleiro',
  'Zagueiro',
  'Lateral',
  'Volante',
  'Meia',
  'Atacante',
  'Ponta',
];

export const POSITION_SHORT = {
  Goleiro: 'GOL',
  Zagueiro: 'ZAG',
  Lateral: 'LAT',
  Volante: 'VOL',
  Meia: 'MEI',
  Atacante: 'ATA',
  Ponta: 'PON',
};

export const POSITION_META = {
  Goleiro: { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(245, 158, 11, 0.35)' },
  Zagueiro: { color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.35)' },
  Lateral: { color: '#2dd4bf', bg: 'rgba(45, 212, 191, 0.14)', border: 'rgba(45, 212, 191, 0.35)' },
  Volante: { color: '#a3e635', bg: 'rgba(163, 230, 53, 0.14)', border: 'rgba(163, 230, 53, 0.35)' },
  Meia: { color: '#39ff14', bg: 'rgba(57, 255, 20, 0.14)', border: 'rgba(57, 255, 20, 0.35)' },
  Atacante: { color: '#fb923c', bg: 'rgba(251, 146, 60, 0.14)', border: 'rgba(251, 146, 60, 0.35)' },
  Ponta: { color: '#facc15', bg: 'rgba(250, 204, 21, 0.14)', border: 'rgba(250, 204, 21, 0.35)' },
};

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatCurrency(value) {
  const num = Number(value);
  return brlFormatter.format(Number.isFinite(num) ? num : 0);
}

export function parseCurrencyInput(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
  const cleaned = String(raw || '').trim().replace(/[R$\s]/g, '');
  if (!cleaned) return NaN;
  // Support Brazilian format "1.250,50" or simple "25,50" or "25.50"
  const normalized = cleaned.includes(',')
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : NaN;
}

export function parseGameDateTime(dateStr, timeStr = '20:00') {
  if (!dateStr) return new Date(0);
  const safeTime = timeStr && /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : '20:00';
  return new Date(`${dateStr}T${safeTime}:00`);
}

export function isGamePast(dateStr, timeStr) {
  const kickoff = parseGameDateTime(dateStr, timeStr);
  // Keep game in "Próximos" until 2 hours after kickoff
  const cutoff = Date.now() - 2 * 60 * 60 * 1000;
  return kickoff.getTime() < cutoff;
}

export function formatGameDateShort(dateStr) {
  if (!dateStr) return '';
  const d = parseGameDateTime(dateStr, '12:00');
  const weekday = d
    .toLocaleDateString('pt-BR', { weekday: 'short' })
    .replace('.', '')
    .toUpperCase();
  const day = String(d.getDate()).padStart(2, '0');
  const month = d
    .toLocaleDateString('pt-BR', { month: 'short' })
    .replace('.', '')
    .toUpperCase();
  return `${weekday}, ${day} ${month}`;
}

export function formatGameDateFull(dateStr) {
  if (!dateStr) return '';
  const d = parseGameDateTime(dateStr, '12:00');
  const formatted = d.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatDayMonth(dateStr) {
  if (!dateStr) return { day: '--', month: '---', weekday: '---' };
  const d = parseGameDateTime(dateStr, '12:00');
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '').toUpperCase(),
    weekday: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').toUpperCase(),
  };
}

export function getGameBadge(dateStr, timeStr) {
  if (isGamePast(dateStr, timeStr)) {
    return { label: 'FINALIZADO', tone: 'muted' };
  }
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const gameDate = parseGameDateTime(dateStr, '12:00');
  const gameStart = new Date(gameDate.getFullYear(), gameDate.getMonth(), gameDate.getDate());
  const diffDays = Math.round((gameStart - todayStart) / (24 * 60 * 60 * 1000));

  if (diffDays <= 0) return { label: 'HOJE', tone: 'neon' };
  if (diffDays === 1) return { label: 'AMANHÃ', tone: 'amber' };
  if (diffDays <= 7) return { label: `EM ${diffDays} DIAS`, tone: 'soft' };
  return { label: formatGameDateShort(dateStr), tone: 'soft' };
}

export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'agora';
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'ontem';
  if (diffDays < 7) return `há ${diffDays} dias`;
  return new Date(isoString).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function offsetDateISO(daysFromNow) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
