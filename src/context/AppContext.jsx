import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { AppContext } from './AppContextObject';
import {
  DB_STORAGE_KEY,
  loadDatabase,
  saveDatabase,
  loadSessionUserId,
  saveSessionUserId,
  hashPassword,
  generateId,
  generateGroupCode,
  getInviteCodeFromUrl,
  clearInviteCodeFromUrl,
} from '../utils/storage';
import { formatGameDateShort, formatCurrency } from '../utils/formatters';

export const AppProvider = ({ children }) => {
  const [inviteCodeFromUrl, setInviteCodeFromUrl] = useState(() => getInviteCodeFromUrl());
  const [db, setDb] = useState(() => loadDatabase());
  const [sessionUserId, setSessionUserId] = useState(() =>
    loadSessionUserId(Boolean(getInviteCodeFromUrl()))
  );
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, tone = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Persist DB changes and keep multiple browser tabs in sync
  const updateDb = useCallback((updater) => {
    setDb((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveDatabase(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === DB_STORAGE_KEY && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          if (parsed && Array.isArray(parsed.groups)) {
            setDb(parsed);
          }
        } catch {
          // Ignore malformed storage events
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const currentUser = useMemo(() => {
    if (!sessionUserId) return null;
    return db.users.find((u) => u.id === sessionUserId) || null;
  }, [db.users, sessionUserId]);

  const currentGroup = useMemo(() => {
    if (!currentUser) return null;
    return db.groups.find((g) => g.id === currentUser.groupId) || null;
  }, [db.groups, currentUser]);

  const groupMembers = useMemo(() => {
    if (!currentGroup) return [];
    return db.users
      .filter((u) => u.groupId === currentGroup.id)
      .sort((a, b) => {
        if (a.role === 'admin' && b.role !== 'admin') return -1;
        if (a.role !== 'admin' && b.role === 'admin') return 1;
        return a.name.localeCompare(b.name, 'pt-BR');
      });
  }, [db.users, currentGroup]);

  const games = useMemo(() => {
    if (!currentGroup) return [];
    return db.games.filter((g) => g.groupId === currentGroup.id);
  }, [db.games, currentGroup]);

  const caixinhas = useMemo(() => {
    if (!currentGroup) return [];
    return db.caixinhas
      .filter((c) => c.groupId === currentGroup.id)
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [db.caixinhas, currentGroup]);

  const notifications = useMemo(() => {
    if (!currentUser || !currentGroup) return [];
    return db.notifications
      .filter((n) => n.userId === currentUser.id && n.groupId === currentGroup.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [db.notifications, currentUser, currentGroup]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const findGroupByCode = useCallback(
    (code) => {
      const normalized = String(code || '').trim().toUpperCase();
      if (!normalized) return null;
      return db.groups.find((g) => g.code.toUpperCase() === normalized) || null;
    },
    [db.groups]
  );

  const setActiveUser = useCallback((userId) => {
    setSessionUserId(userId);
    saveSessionUserId(userId);
  }, []);

  const registerAndCreateGroup = useCallback(
    ({ name, email, password, groupName, position = '' }) => {
      const trimmedName = String(name || '').trim();
      const trimmedEmail = String(email || '').trim().toLowerCase();
      const finalGroupName = String(groupName || '').trim() || 'Pelada FC';

      if (!trimmedName) return { ok: false, error: 'Informe seu nome.' };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        return { ok: false, error: 'Informe um e-mail válido.' };
      }
      if (!password || password.length < 6) {
        return { ok: false, error: 'A senha precisa ter pelo menos 6 caracteres.' };
      }

      const emailExists = db.users.some((u) => u.email.toLowerCase() === trimmedEmail);
      if (emailExists) {
        return { ok: false, error: 'Este e-mail já está cadastrado. Tente entrar na sua conta.' };
      }

      const nowIso = new Date().toISOString();
      const groupId = generateId('grp');
      const userId = generateId('usr');
      const groupCode = generateGroupCode(db.groups.map((g) => g.code));

      const newGroup = {
        id: groupId,
        name: finalGroupName,
        code: groupCode,
        createdBy: userId,
        createdAt: nowIso,
      };

      const newUser = {
        id: userId,
        groupId,
        name: trimmedName,
        email: trimmedEmail,
        passwordHash: hashPassword(password),
        role: 'admin',
        position,
        photo: '',
        createdAt: nowIso,
      };

      updateDb((prev) => ({
        ...prev,
        groups: [...prev.groups, newGroup],
        users: [...prev.users, newUser],
      }));

      setActiveUser(userId);
      clearInviteCodeFromUrl();
      setInviteCodeFromUrl('');
      showToast(`Grupo "${finalGroupName}" criado! Você é o Admin.`, 'success');
      return { ok: true, user: newUser, group: newGroup };
    },
    [db.users, db.groups, updateDb, setActiveUser, showToast]
  );

  const registerAndJoinGroup = useCallback(
    ({ name, email, password, groupCode, position = '' }) => {
      const trimmedName = String(name || '').trim();
      const trimmedEmail = String(email || '').trim().toLowerCase();
      const normalizedCode = String(groupCode || '').trim().toUpperCase();

      if (!trimmedName) return { ok: false, error: 'Informe seu nome.' };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        return { ok: false, error: 'Informe um e-mail válido.' };
      }
      if (!password || password.length < 6) {
        return { ok: false, error: 'A senha precisa ter pelo menos 6 caracteres.' };
      }
      if (!normalizedCode) {
        return { ok: false, error: 'Informe o código do grupo para entrar.' };
      }

      const targetGroup = db.groups.find((g) => g.code.toUpperCase() === normalizedCode);
      if (!targetGroup) {
        return {
          ok: false,
          error: `Nenhum grupo encontrado com o código "${normalizedCode}". Confira com o Admin.`,
        };
      }

      const emailExists = db.users.some((u) => u.email.toLowerCase() === trimmedEmail);
      if (emailExists) {
        return { ok: false, error: 'Este e-mail já está cadastrado. Faça login para acessar.' };
      }

      const nowIso = new Date().toISOString();
      const userId = generateId('usr');

      const newUser = {
        id: userId,
        groupId: targetGroup.id,
        name: trimmedName,
        email: trimmedEmail,
        passwordHash: hashPassword(password),
        role: 'member',
        position,
        photo: '',
        createdAt: nowIso,
      };

      const existingGroupUsers = db.users.filter((u) => u.groupId === targetGroup.id);
      const joinNotifications = existingGroupUsers.map((member) => ({
        id: generateId('ntf'),
        groupId: targetGroup.id,
        userId: member.id,
        type: 'new_member',
        title: 'Novo jogador na área! 👟',
        message: `${trimmedName} entrou no grupo ${targetGroup.name}.`,
        targetTab: '/perfil',
        targetId: userId,
        read: false,
        createdAt: nowIso,
      }));

      updateDb((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        notifications: [...prev.notifications, ...joinNotifications],
      }));

      setActiveUser(userId);
      clearInviteCodeFromUrl();
      setInviteCodeFromUrl('');
      showToast(`Bem-vindo ao ${targetGroup.name}, ${trimmedName}!`, 'success');
      return { ok: true, user: newUser, group: targetGroup };
    },
    [db.groups, db.users, updateDb, setActiveUser, showToast]
  );

  const loginWithCredentials = useCallback(
    ({ email, password }) => {
      const trimmedEmail = String(email || '').trim().toLowerCase();
      if (!trimmedEmail || !password) {
        return { ok: false, error: 'Preencha e-mail e senha.' };
      }
      const found = db.users.find((u) => u.email.toLowerCase() === trimmedEmail);
      if (!found || found.passwordHash !== hashPassword(password)) {
        return { ok: false, error: 'E-mail ou senha incorretos.' };
      }
      setActiveUser(found.id);
      clearInviteCodeFromUrl();
      setInviteCodeFromUrl('');
      showToast(`Fala, ${found.name.split(' ')[0]}! Bom jogo.`, 'success');
      return { ok: true, user: found };
    },
    [db.users, setActiveUser, showToast]
  );

  const loginDemo = useCallback(
    (role = 'admin') => {
      const targetId = role === 'admin' ? 'usr_rafael' : 'usr_lucas';
      const user = db.users.find((u) => u.id === targetId);
      if (!user) return { ok: false, error: 'Conta demo indisponível.' };
      setActiveUser(user.id);
      clearInviteCodeFromUrl();
      setInviteCodeFromUrl('');
      showToast(
        role === 'admin'
          ? 'Entrou como Admin (Rafael Silva) — Pelada FC'
          : 'Entrou como Membro (Lucas Mendes) — Pelada FC',
        'success'
      );
      return { ok: true, user };
    },
    [db.users, setActiveUser, showToast]
  );

  const logout = useCallback(() => {
    setActiveUser(null);
    showToast('Você saiu da sua conta.', 'info');
  }, [setActiveUser, showToast]);

  const updateProfile = useCallback(
    ({ name, position, photo }) => {
      if (!currentUser) return;
      const cleanName = String(name || '').trim() || currentUser.name;
      updateDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                name: cleanName,
                position: position !== undefined ? position : u.position,
                photo: photo !== undefined ? photo : u.photo,
              }
            : u
        ),
      }));
      showToast('Perfil atualizado com sucesso!', 'success');
    },
    [currentUser, updateDb, showToast]
  );

  const updateGroupName = useCallback(
    (newName) => {
      if (!currentUser || currentUser.role !== 'admin' || !currentGroup) return;
      const clean = String(newName || '').trim();
      if (!clean) return;
      updateDb((prev) => ({
        ...prev,
        groups: prev.groups.map((g) => (g.id === currentGroup.id ? { ...g, name: clean } : g)),
      }));
      showToast(`Nome do grupo alterado para "${clean}".`, 'success');
    },
    [currentUser, currentGroup, updateDb, showToast]
  );

  const addGame = useCallback(
    ({ date, time, location, notes = '', pricePerPlayer = null }) => {
      if (!currentUser || currentUser.role !== 'admin' || !currentGroup) return null;

      const nowIso = new Date().toISOString();
      const gameId = generateId('gam');
      const cleanLocation = String(location || '').trim();
      const cleanNotes = String(notes || '').trim();
      const parsedPrice =
        pricePerPlayer !== null && pricePerPlayer !== '' && Number(pricePerPlayer) > 0
          ? Number(pricePerPlayer)
          : null;

      const newGame = {
        id: gameId,
        groupId: currentGroup.id,
        date,
        time,
        location: cleanLocation,
        notes: cleanNotes,
        pricePerPlayer: parsedPrice,
        createdBy: currentUser.id,
        createdAt: nowIso,
        responses: {},
      };

      // Notify every member in the group
      const members = db.users.filter((u) => u.groupId === currentGroup.id);
      const dateLabel = formatGameDateShort(date);
      const newNotifs = members.map((member) => ({
        id: generateId('ntf'),
        groupId: currentGroup.id,
        userId: member.id,
        type: 'new_game',
        title: 'Novo jogo marcado! ⚽',
        message: `${dateLabel} às ${time} — ${cleanLocation}`,
        targetTab: '/jogos',
        targetId: gameId,
        read: false,
        createdAt: nowIso,
      }));

      updateDb((prev) => ({
        ...prev,
        games: [newGame, ...prev.games],
        notifications: [...newNotifs, ...prev.notifications],
      }));

      showToast('Jogo criado e todos os membros foram notificados!', 'success');
      return newGame;
    },
    [currentUser, currentGroup, db.users, updateDb, showToast]
  );

  const deleteGame = useCallback(
    (gameId) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      updateDb((prev) => ({
        ...prev,
        games: prev.games.filter((g) => g.id !== gameId),
      }));
      showToast('Jogo removido da agenda.', 'info');
    },
    [currentUser, updateDb, showToast]
  );

  const updateAttendance = useCallback(
    (gameId, status) => {
      if (!currentUser) return;
      const nowIso = new Date().toISOString();
      updateDb((prev) => ({
        ...prev,
        games: prev.games.map((g) => {
          if (g.id !== gameId) return g;
          const prevResp = g.responses?.[currentUser.id];
          return {
            ...g,
            responses: {
              ...(g.responses || {}),
              [currentUser.id]: {
                status,
                paid: prevResp ? Boolean(prevResp.paid) : false,
                updatedAt: nowIso,
              },
            },
          };
        }),
      }));
    },
    [currentUser, updateDb]
  );

  const togglePayment = useCallback(
    (gameId, playerId) => {
      if (!currentUser || currentUser.role !== 'admin' || !currentGroup) return;
      const nowIso = new Date().toISOString();
      let markedAsPaid = false;
      let gameDateLabel = '';

      updateDb((prev) => {
        const nextGames = prev.games.map((g) => {
          if (g.id !== gameId) return g;
          const existing = g.responses?.[playerId];
          if (!existing) return g;
          const nextPaid = !existing.paid;
          markedAsPaid = nextPaid;
          gameDateLabel = formatGameDateShort(g.date);
          return {
            ...g,
            responses: {
              ...g.responses,
              [playerId]: {
                ...existing,
                paid: nextPaid,
              },
            },
          };
        });

        const nextNotifications =
          markedAsPaid && playerId !== currentUser.id
            ? [
                {
                  id: generateId('ntf'),
                  groupId: currentGroup.id,
                  userId: playerId,
                  type: 'payment_updated',
                  title: 'Pagamento confirmado ✅',
                  message: `Seu pagamento do jogo (${gameDateLabel}) foi marcado como Pago.`,
                  targetTab: '/pagamentos',
                  targetId: gameId,
                  read: false,
                  createdAt: nowIso,
                },
                ...prev.notifications,
              ]
            : prev.notifications;

        return {
          ...prev,
          games: nextGames,
          notifications: nextNotifications,
        };
      });
    },
    [currentUser, currentGroup, updateDb]
  );

  const addCaixinha = useCallback(
    ({ name, target, description = '' }) => {
      if (!currentUser || currentUser.role !== 'admin' || !currentGroup) return null;
      const nowIso = new Date().toISOString();
      const newItem = {
        id: generateId('cx'),
        groupId: currentGroup.id,
        name: String(name || '').trim(),
        description: String(description || '').trim(),
        target: Number(target),
        current: 0,
        completed: false,
        completedAt: null,
        createdBy: currentUser.id,
        createdAt: nowIso,
        contributions: [],
      };
      updateDb((prev) => ({
        ...prev,
        caixinhas: [newItem, ...prev.caixinhas],
      }));
      showToast(`Caixinha "${newItem.name}" criada!`, 'success');
      return newItem;
    },
    [currentUser, currentGroup, updateDb, showToast]
  );

  const addContribution = useCallback(
    (caixinhaId, { amount, note = '' }) => {
      if (!currentUser || currentUser.role !== 'admin' || !currentGroup) {
        return { ok: false, justCompleted: false };
      }
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return { ok: false, justCompleted: false };
      }

      const targetItem = db.caixinhas.find((c) => c.id === caixinhaId);
      if (!targetItem) return { ok: false, justCompleted: false };

      const newTotal = Math.round((targetItem.current + numericAmount) * 100) / 100;
      const nowCompleted = newTotal >= targetItem.target;
      const justCompleted = !targetItem.completed && nowCompleted;
      const nowIso = new Date().toISOString();

      const contribution = {
        id: generateId('ctr'),
        amount: numericAmount,
        note: String(note || '').trim(),
        addedBy: currentUser.name,
        createdAt: nowIso,
      };

      const members = db.users.filter((u) => u.groupId === currentGroup.id);
      const goalNotifications = justCompleted
        ? members.map((member) => ({
            id: generateId('ntf'),
            groupId: currentGroup.id,
            userId: member.id,
            type: 'vaquinha_completed',
            title: 'Meta atingida na Vaquinha! 🎉',
            message: `A caixinha "${targetItem.name}" chegou a ${formatCurrency(targetItem.target)}!`,
            targetTab: '/vaquinha',
            targetId: caixinhaId,
            read: false,
            createdAt: nowIso,
          }))
        : [];

      updateDb((prev) => ({
        ...prev,
        caixinhas: prev.caixinhas.map((c) =>
          c.id === caixinhaId
            ? {
                ...c,
                current: newTotal,
                completed: c.completed || nowCompleted,
                completedAt: justCompleted ? nowIso : c.completedAt,
                contributions: [contribution, ...(c.contributions || [])],
              }
            : c
        ),
        notifications: [...goalNotifications, ...prev.notifications],
      }));

      if (justCompleted) {
        showToast(`Meta de "${targetItem.name}" atingida! 🎉`, 'success');
      } else {
        showToast(`Contribuição de ${formatCurrency(numericAmount)} registrada!`, 'success');
      }

      return { ok: true, justCompleted };
    },
    [currentUser, currentGroup, db.caixinhas, db.users, updateDb, showToast]
  );

  const deleteCaixinha = useCallback(
    (caixinhaId) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      updateDb((prev) => ({
        ...prev,
        caixinhas: prev.caixinhas.filter((c) => c.id !== caixinhaId),
      }));
      showToast('Caixinha removida.', 'info');
    },
    [currentUser, updateDb, showToast]
  );

  const markNotificationRead = useCallback(
    (notificationId) => {
      updateDb((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        ),
      }));
    },
    [updateDb]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser || !currentGroup) return;
    updateDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id && n.groupId === currentGroup.id ? { ...n, read: true } : n
      ),
    }));
  }, [currentUser, currentGroup, updateDb]);

  const value = useMemo(
    () => ({
      currentUser,
      currentGroup,
      groupMembers,
      games,
      caixinhas,
      notifications,
      unreadCount,
      inviteCodeFromUrl,
      toast,
      showToast,
      findGroupByCode,
      registerAndCreateGroup,
      registerAndJoinGroup,
      loginWithCredentials,
      loginDemo,
      logout,
      updateProfile,
      updateGroupName,
      addGame,
      deleteGame,
      updateAttendance,
      togglePayment,
      addCaixinha,
      addContribution,
      deleteCaixinha,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      currentUser,
      currentGroup,
      groupMembers,
      games,
      caixinhas,
      notifications,
      unreadCount,
      inviteCodeFromUrl,
      toast,
      showToast,
      findGroupByCode,
      registerAndCreateGroup,
      registerAndJoinGroup,
      loginWithCredentials,
      loginDemo,
      logout,
      updateProfile,
      updateGroupName,
      addGame,
      deleteGame,
      updateAttendance,
      togglePayment,
      addCaixinha,
      addContribution,
      deleteCaixinha,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
