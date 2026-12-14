import { offsetDateISO } from './formatters.js';

export const DB_STORAGE_KEY = 'pelada_fc_db_v2';
export const SESSION_STORAGE_KEY = 'pelada_fc_session_v2';
export const LAST_SESSION_KEY = 'pelada_fc_last_session_v2';

export function hashPassword(password, salt = 'pelada_fc_2026') {
  const input = `${salt}:${String(password)}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `h2_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function generateGroupCode(existingCodes = []) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const taken = new Set(existingCodes.map((c) => String(c).toUpperCase()));
  for (let attempt = 0; attempt < 30; attempt += 1) {
    let code = 'PFC';
    for (let i = 0; i < 4; i += 1) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    if (!taken.has(code)) return code;
  }
  return `PFC${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

export function buildInviteUrl(groupCode) {
  if (!groupCode) return '';
  if (typeof window === 'undefined') return `com.peladafc.app://convite/${groupCode}`;
  const isCapacitorHost =
    window.location.hostname === 'localhost' && window.location.protocol === 'https:';
  if (isCapacitorHost || window.Capacitor?.isNativePlatform?.()) {
    return `com.peladafc.app://convite/${groupCode}`;
  }
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('convite', groupCode);
  return url.toString();
}

export function getInviteCodeFromUrl() {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('convite') || params.get('codigo') || '';
  return raw.trim().toUpperCase();
}

export function clearInviteCodeFromUrl() {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (url.searchParams.has('convite') || url.searchParams.has('codigo')) {
    url.searchParams.delete('convite');
    url.searchParams.delete('codigo');
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  }
}

export function createSeedDatabase() {
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();
  const daysAgo = (d) => new Date(now - d * 24 * 3600 * 1000).toISOString();

  const demoPass = hashPassword('123456');

  const demoUsers = [
    {
      id: 'usr_rafael',
      groupId: 'grp_demo',
      name: 'Rafael Silva',
      email: 'admin@peladafc.com',
      passwordHash: demoPass,
      role: 'admin',
      position: 'Meia',
      photo: '',
      createdAt: daysAgo(30),
    },
    {
      id: 'usr_lucas',
      groupId: 'grp_demo',
      name: 'Lucas Mendes',
      email: 'lucas@peladafc.com',
      passwordHash: demoPass,
      role: 'member',
      position: 'Atacante',
      photo: '',
      createdAt: daysAgo(28),
    },
    {
      id: 'usr_thiago',
      groupId: 'grp_demo',
      name: 'Thiago Costa',
      email: 'thiago@peladafc.com',
      passwordHash: demoPass,
      role: 'member',
      position: 'Goleiro',
      photo: '',
      createdAt: daysAgo(27),
    },
    {
      id: 'usr_bruno',
      groupId: 'grp_demo',
      name: 'Bruno Oliveira',
      email: 'bruno@peladafc.com',
      passwordHash: demoPass,
      role: 'member',
      position: 'Zagueiro',
      photo: '',
      createdAt: daysAgo(25),
    },
    {
      id: 'usr_gabriel',
      groupId: 'grp_demo',
      name: 'Gabriel Rocha',
      email: 'gabriel@peladafc.com',
      passwordHash: demoPass,
      role: 'member',
      position: 'Lateral',
      photo: '',
      createdAt: daysAgo(22),
    },
    {
      id: 'usr_matheus',
      groupId: 'grp_demo',
      name: 'Matheus Lima',
      email: 'matheus@peladafc.com',
      passwordHash: demoPass,
      role: 'member',
      position: 'Ponta',
      photo: '',
      createdAt: daysAgo(20),
    },
  ];

  const upcomingDate1 = offsetDateISO(2);
  const upcomingDate2 = offsetDateISO(9);
  const pastDate1 = offsetDateISO(-5);

  const demoGames = [
    {
      id: 'gam_demo_1',
      groupId: 'grp_demo',
      date: upcomingDate1,
      time: '20:30',
      location: 'Arena Society Central — Quadra 2',
      notes: 'Chegar 15 min antes para tirar os times. Levar chuteira society.',
      pricePerPlayer: 25,
      createdBy: 'usr_rafael',
      createdAt: hoursAgo(6),
      responses: {
        usr_rafael: { status: 'vou', paid: true, updatedAt: hoursAgo(6) },
        usr_thiago: { status: 'vou', paid: true, updatedAt: hoursAgo(5) },
        usr_bruno: { status: 'vou', paid: false, updatedAt: hoursAgo(4) },
        usr_lucas: { status: 'vou', paid: false, updatedAt: hoursAgo(3) },
        usr_matheus: { status: 'nao_vou', paid: false, updatedAt: hoursAgo(2) },
      },
    },
    {
      id: 'gam_demo_2',
      groupId: 'grp_demo',
      date: upcomingDate2,
      time: '19:30',
      location: 'Complexo Esportivo Vila Verde',
      notes: 'Pelada especial + resenha pós-jogo na churrasqueira.',
      pricePerPlayer: 30,
      createdBy: 'usr_rafael',
      createdAt: hoursAgo(2),
      responses: {
        usr_rafael: { status: 'vou', paid: true, updatedAt: hoursAgo(2) },
        usr_thiago: { status: 'vou', paid: false, updatedAt: hoursAgo(1) },
      },
    },
    {
      id: 'gam_demo_past_1',
      groupId: 'grp_demo',
      date: pastDate1,
      time: '20:30',
      location: 'Arena Society Central — Quadra 1',
      notes: 'Placar final: Time Verde 7 x 6 Time Preto. Jogaço!',
      pricePerPlayer: 25,
      createdBy: 'usr_rafael',
      createdAt: daysAgo(10),
      responses: {
        usr_rafael: { status: 'vou', paid: true, updatedAt: daysAgo(7) },
        usr_lucas: { status: 'vou', paid: true, updatedAt: daysAgo(7) },
        usr_thiago: { status: 'vou', paid: true, updatedAt: daysAgo(6) },
        usr_bruno: { status: 'vou', paid: true, updatedAt: daysAgo(6) },
        usr_gabriel: { status: 'vou', paid: true, updatedAt: daysAgo(6) },
        usr_matheus: { status: 'vou', paid: false, updatedAt: daysAgo(5) },
      },
    },
  ];

  const demoCaixinhas = [
    {
      id: 'cx_demo_1',
      groupId: 'grp_demo',
      name: 'Bola Nova',
      description: 'Bola oficial society Penalty S11 para substituir a antiga.',
      target: 240,
      current: 180,
      completed: false,
      completedAt: null,
      createdBy: 'usr_rafael',
      createdAt: daysAgo(9),
      contributions: [
        { id: 'ctr_1', amount: 80, note: 'Rafael e Thiago', addedBy: 'Rafael Silva', createdAt: daysAgo(8) },
        { id: 'ctr_2', amount: 60, note: 'Lucas e Bruno', addedBy: 'Rafael Silva', createdAt: daysAgo(4) },
        { id: 'ctr_3', amount: 40, note: 'Gabriel', addedBy: 'Rafael Silva', createdAt: daysAgo(1) },
      ],
    },
    {
      id: 'cx_demo_2',
      groupId: 'grp_demo',
      name: 'Jogo de Coletes',
      description: '14 coletes dupla-face verde neon e preto com numeração.',
      target: 210,
      current: 210,
      completed: true,
      completedAt: daysAgo(12),
      createdBy: 'usr_rafael',
      createdAt: daysAgo(20),
      contributions: [
        { id: 'ctr_4', amount: 120, note: 'Rateio inicial da galera', addedBy: 'Rafael Silva', createdAt: daysAgo(18) },
        { id: 'ctr_5', amount: 90, note: 'Fechamento da meta', addedBy: 'Rafael Silva', createdAt: daysAgo(12) },
      ],
    },
  ];

  const demoNotifications = [
    {
      id: 'ntf_demo_1',
      groupId: 'grp_demo',
      userId: 'usr_rafael',
      type: 'new_game',
      title: 'Novo jogo marcado! ⚽',
      message: 'Complexo Esportivo Vila Verde às 19:30. Confirme sua presença!',
      targetTab: '/jogos',
      targetId: 'gam_demo_2',
      read: false,
      createdAt: hoursAgo(2),
    },
    {
      id: 'ntf_demo_2',
      groupId: 'grp_demo',
      userId: 'usr_lucas',
      type: 'new_game',
      title: 'Novo jogo marcado! ⚽',
      message: 'Complexo Esportivo Vila Verde às 19:30. Confirme sua presença!',
      targetTab: '/jogos',
      targetId: 'gam_demo_2',
      read: false,
      createdAt: hoursAgo(2),
    },
    {
      id: 'ntf_demo_3',
      groupId: 'grp_demo',
      userId: 'usr_lucas',
      type: 'vaquinha_completed',
      title: 'Meta atingida na Vaquinha! 🎉',
      message: 'A caixinha "Jogo de Coletes" alcançou R$ 210,00!',
      targetTab: '/vaquinha',
      targetId: 'cx_demo_2',
      read: true,
      createdAt: daysAgo(12),
    },
  ];

  return {
    groups: [
      {
        id: 'grp_demo',
        name: 'Pelada FC',
        code: 'PELADA26',
        createdBy: 'usr_rafael',
        createdAt: daysAgo(30),
      },
    ],
    users: demoUsers,
    games: demoGames,
    caixinhas: demoCaixinhas,
    notifications: demoNotifications,
  };
}

export function loadDatabase() {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.groups) && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to seed db if corrupted
  }
  const seeded = createSeedDatabase();
  saveDatabase(seeded);
  return seeded;
}

export function saveDatabase(db) {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadSessionUserId(hasInviteInUrl = false) {
  try {
    // If arriving via an invite link, always show the join/signup experience first
    if (hasInviteInUrl) return null;
    const tabSession = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (tabSession) return tabSession;
    return localStorage.getItem(LAST_SESSION_KEY) || null;
  } catch {
    return null;
  }
}

export function saveSessionUserId(userId) {
  try {
    if (userId) {
      sessionStorage.setItem(SESSION_STORAGE_KEY, userId);
      localStorage.setItem(LAST_SESSION_KEY, userId);
    } else {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(LAST_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
