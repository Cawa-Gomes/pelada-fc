import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { AppContext } from './AppContextObject';
import { useToast } from './toastHooks';
import {
  supabase,
  isNativeApp,
  startGoogleOAuth,
  handleIncomingAppUrl,
} from '../lib/supabase';
import { getInviteCodeFromUrl, clearInviteCodeFromUrl } from '../utils/storage';
import { formatCurrency } from '../utils/formatters';

const PENDING_INVITE_KEY = 'pelada_fc_pending_invite';

function readStoredInvite() {
  try {
    const fromUrl = getInviteCodeFromUrl();
    if (fromUrl) {
      localStorage.setItem(PENDING_INVITE_KEY, fromUrl);
      return fromUrl;
    }
    return localStorage.getItem(PENDING_INVITE_KEY) || '';
  } catch {
    return '';
  }
}

function savePendingInvite(code) {
  try {
    if (code) {
      localStorage.setItem(PENDING_INVITE_KEY, code);
    } else {
      localStorage.removeItem(PENDING_INVITE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function translateAuthError(rawMessage = '') {
  const msg = String(rawMessage || '').toLowerCase();
  if (msg.includes('invalid login credentials')) return 'E-mail ou senha incorretos.';
  if (msg.includes('email not confirmed')) {
    return 'Confirme seu e-mail pelo link enviado antes de entrar (ou use o botão Google).';
  }
  if (msg.includes('user already registered')) {
    return 'Este e-mail já está cadastrado. Tente entrar na sua conta.';
  }
  if (msg.includes('password should be at least')) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (msg.includes('provider is not enabled')) {
    return 'O provedor Google ainda não foi ativado no painel do Supabase.';
  }
  if (msg.includes('rate limit')) {
    return 'Muitas tentativas em sequência. Aguarde um minuto e tente novamente.';
  }
  return rawMessage || 'Ocorreu um erro. Tente novamente.';
}

function mapProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    groupId: row.group_id,
    name: row.name || 'Jogador',
    email: row.email || '',
    role: row.role || 'member',
    position: row.position || '',
    photo: row.photo || '',
    createdAt: row.created_at,
  };
}

function mapGroup(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

export const AppProvider = ({ children }) => {
  const { showToast } = useToast();

  const [authLoading, setAuthLoading] = useState(true);
  const [authUser, setAuthUser] = useState(null);
  const [pendingInviteCode, setPendingInviteCode] = useState(() => readStoredInvite());

  const [currentUser, setCurrentUser] = useState(null);
  const [currentGroup, setCurrentGroup] = useState(null);
  const [groupMembers, setGroupMembers] = useState([]);
  const [games, setGames] = useState([]);
  const [caixinhas, setCaixinhas] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const refreshTimerRef = useRef(null);
  const currentUserIdRef = useRef(null);

  const resetGroupData = useCallback(() => {
    setCurrentGroup(null);
    setGroupMembers([]);
    setGames([]);
    setCaixinhas([]);
    setNotifications([]);
  }, []);

  const fetchAllGroupData = useCallback(async (userId) => {
    if (!userId) {
      setCurrentUser(null);
      resetGroupData();
      return;
    }

    // 1. Fetch user's own profile
    const { data: profileRow, error: profileErr } = await supabase
      .from('profiles')
      .select('id, group_id, name, email, role, position, photo, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (profileErr) {
      console.error('Erro ao carregar perfil:', profileErr);
      return;
    }

    const mappedUser = mapProfile(profileRow);
    setCurrentUser(mappedUser);

    if (!mappedUser?.groupId) {
      resetGroupData();
      return;
    }

    const gid = mappedUser.groupId;

    // 2. Fetch group, members, games, responses, caixinhas, contributions, and notifications in parallel
    const [
      groupRes,
      membersRes,
      gamesRes,
      responsesRes,
      caixinhasRes,
      contribsRes,
      notifsRes,
    ] = await Promise.all([
      supabase.from('groups').select('id, name, code, created_by, created_at').eq('id', gid).maybeSingle(),
      supabase
        .from('profiles')
        .select('id, group_id, name, email, role, position, photo, created_at')
        .eq('group_id', gid),
      supabase
        .from('games')
        .select('id, group_id, date, time, location, notes, price_per_player, created_by, created_at')
        .eq('group_id', gid)
        .order('date', { ascending: false }),
      supabase
        .from('game_responses')
        .select('game_id, user_id, status, paid, updated_at')
        .eq('group_id', gid),
      supabase
        .from('caixinhas')
        .select('id, group_id, name, description, target_amount, current_amount, completed, completed_at, created_by, created_at')
        .eq('group_id', gid)
        .order('created_at', { ascending: false }),
      supabase
        .from('caixinha_contributions')
        .select('id, caixinha_id, amount, note, added_by, created_at')
        .eq('group_id', gid)
        .order('created_at', { ascending: false }),
      supabase
        .from('notifications')
        .select('id, group_id, user_id, type, title, message, target_tab, target_id, read, created_at')
        .eq('group_id', gid)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(60),
    ]);

    if (groupRes.data) {
      setCurrentGroup(mapGroup(groupRes.data));
    }

    if (membersRes.data) {
      const sortedMembers = membersRes.data.map(mapProfile).sort((a, b) => {
        if (a.role === 'admin' && b.role !== 'admin') return -1;
        if (a.role !== 'admin' && b.role === 'admin') return 1;
        return a.name.localeCompare(b.name, 'pt-BR');
      });
      setGroupMembers(sortedMembers);
    }

    if (gamesRes.data) {
      const responsesByGame = {};
      (responsesRes.data || []).forEach((r) => {
        if (!responsesByGame[r.game_id]) responsesByGame[r.game_id] = {};
        responsesByGame[r.game_id][r.user_id] = {
          status: r.status,
          paid: Boolean(r.paid),
          updatedAt: r.updated_at,
        };
      });

      setGames(
        gamesRes.data.map((g) => ({
          id: g.id,
          groupId: g.group_id,
          date: g.date,
          time: g.time,
          location: g.location,
          notes: g.notes || '',
          pricePerPlayer: g.price_per_player !== null ? Number(g.price_per_player) : null,
          createdBy: g.created_by,
          createdAt: g.created_at,
          responses: responsesByGame[g.id] || {},
        }))
      );
    }

    if (caixinhasRes.data) {
      const contribsByCx = {};
      (contribsRes.data || []).forEach((c) => {
        if (!contribsByCx[c.caixinha_id]) contribsByCx[c.caixinha_id] = [];
        contribsByCx[c.caixinha_id].push({
          id: c.id,
          amount: Number(c.amount),
          note: c.note || '',
          addedBy: c.added_by || 'Admin',
          createdAt: c.created_at,
        });
      });

      const mappedCx = caixinhasRes.data
        .map((c) => ({
          id: c.id,
          groupId: c.group_id,
          name: c.name,
          description: c.description || '',
          target: Number(c.target_amount),
          current: Number(c.current_amount),
          completed: Boolean(c.completed),
          completedAt: c.completed_at,
          createdBy: c.created_by,
          createdAt: c.created_at,
          contributions: contribsByCx[c.id] || [],
        }))
        .sort((a, b) => {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          return new Date(b.createdAt) - new Date(a.createdAt);
        });
      setCaixinhas(mappedCx);
    }

    if (notifsRes.data) {
      setNotifications(
        notifsRes.data.map((n) => ({
          id: n.id,
          groupId: n.group_id,
          userId: n.user_id,
          type: n.type,
          title: n.title,
          message: n.message,
          targetTab: n.target_tab || '/jogos',
          targetId: n.target_id,
          read: Boolean(n.read),
          createdAt: n.created_at,
        }))
      );
    }
  }, [resetGroupData]);

  const scheduleRefresh = useCallback(
    (userId) => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = setTimeout(() => {
        fetchAllGroupData(userId);
      }, 150);
    },
    [fetchAllGroupData]
  );

  // 1. Bootstrap auth session + subscribe to auth changes
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!mounted) return;
        const user = session?.user || null;
        currentUserIdRef.current = user?.id || null;
        setAuthUser(user);

        if (user) {
          await fetchAllGroupData(user.id);
        }
      } finally {
        if (mounted) setAuthLoading(false);
      }
    };

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user || null;
      const prevId = currentUserIdRef.current;
      currentUserIdRef.current = user?.id || null;
      setAuthUser(user);

      if (!user) {
        setCurrentUser(null);
        resetGroupData();
        setAuthLoading(false);
      } else if (user.id !== prevId) {
        // Defer DB fetch outside auth callback to avoid lock contention
        setTimeout(() => {
          fetchAllGroupData(user.id).finally(() => setAuthLoading(false));
        }, 0);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, [fetchAllGroupData, resetGroupData]);

  // 2. Native Android & iOS Deep Link listener (Google OAuth PKCE callback & invite links)
  useEffect(() => {
    if (!isNativeApp()) return undefined;

    let listenerHandle = null;
    CapacitorApp.addListener('appUrlOpen', async ({ url }) => {
      const outcome = await handleIncomingAppUrl(url);
      if (outcome.type === 'invite' && outcome.code) {
        savePendingInvite(outcome.code);
        setPendingInviteCode(outcome.code);
        showToast(`Código de convite ${outcome.code} detectado!`, 'info');
      } else if (outcome.type === 'error') {
        showToast(translateAuthError(outcome.error), 'error');
      }
    }).then((handle) => {
      listenerHandle = handle;
    });

    return () => {
      if (listenerHandle) {
        listenerHandle.remove();
      }
    };
  }, [showToast]);

  // 3. Real-time sync across all phones in the same group
  useEffect(() => {
    const groupId = currentGroup?.id;
    const userId = authUser?.id;
    if (!groupId || !userId) return undefined;

    const channel = supabase
      .channel(`pelada-group-${groupId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'groups', filter: `id=eq.${groupId}` },
        () => scheduleRefresh(userId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `group_id=eq.${groupId}` },
        () => scheduleRefresh(userId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'games', filter: `group_id=eq.${groupId}` },
        () => scheduleRefresh(userId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_responses', filter: `group_id=eq.${groupId}` },
        () => scheduleRefresh(userId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'caixinhas', filter: `group_id=eq.${groupId}` },
        () => scheduleRefresh(userId)
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'caixinha_contributions',
          filter: `group_id=eq.${groupId}`,
        },
        () => scheduleRefresh(userId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => scheduleRefresh(userId)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentGroup?.id, authUser?.id, scheduleRefresh]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  // --- Auth actions ---
  const signInWithGoogle = useCallback(async () => {
    try {
      await startGoogleOAuth();
      return { ok: true };
    } catch (err) {
      const message = translateAuthError(err?.message);
      showToast(message, 'error');
      return { ok: false, error: message };
    }
  }, [showToast]);

  const loginWithCredentials = useCallback(
    async ({ email, password }) => {
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail || !password) {
        return { ok: false, error: 'Preencha e-mail e senha.' };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        return { ok: false, error: translateAuthError(error.message) };
      }
      showToast('Login realizado! Bom jogo.', 'success');
      return { ok: true };
    },
    [showToast]
  );

  const signUpWithEmail = useCallback(async ({ name, email, password }) => {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanName) return { ok: false, error: 'Informe seu nome.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Informe um e-mail válido.' };
    }
    if (!password || password.length < 6) {
      return { ok: false, error: 'A senha precisa ter pelo menos 6 caracteres.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { full_name: cleanName },
        emailRedirectTo: isNativeApp() ? 'com.peladafc.app://auth/callback' : window.location.origin,
      },
    });

    if (error) {
      return { ok: false, error: translateAuthError(error.message) };
    }

    if (data?.user && !data?.session) {
      return {
        ok: true,
        needsEmailConfirmation: true,
        message:
          'Conta criada! Confirme o link enviado ao seu e-mail para entrar — ou use o botão Google.',
      };
    }

    return { ok: true };
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setAuthUser(null);
    setCurrentUser(null);
    resetGroupData();
    showToast('Você saiu da sua conta.', 'info');
  }, [resetGroupData, showToast]);

  // --- Group Onboarding actions ---
  const findGroupByCode = useCallback(async (code) => {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return null;
    const { data, error } = await supabase.rpc('lookup_group_by_code', { p_code: clean });
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return data[0];
  }, []);

  const createGroup = useCallback(
    async ({ groupName, userName, position = '', photo = '' }) => {
      const { data, error } = await supabase.rpc('create_group_with_admin', {
        p_group_name: String(groupName || '').trim() || 'Pelada FC',
        p_user_name: String(userName || '').trim() || null,
        p_position: position || '',
        p_photo: photo || null,
      });

      if (error) {
        return { ok: false, error: error.message || 'Erro ao criar grupo.' };
      }

      savePendingInvite('');
      setPendingInviteCode('');
      clearInviteCodeFromUrl();

      if (authUser?.id) {
        await fetchAllGroupData(authUser.id);
      }
      showToast(`Grupo "${data?.name || 'Pelada FC'}" criado! Você é o Admin.`, 'success');
      return { ok: true, group: data };
    },
    [authUser?.id, fetchAllGroupData, showToast]
  );

  const joinGroup = useCallback(
    async ({ groupCode, userName, position = '', photo = '' }) => {
      const cleanCode = String(groupCode || '').trim().toUpperCase();
      if (!cleanCode) return { ok: false, error: 'Informe o código do grupo.' };

      const { data, error } = await supabase.rpc('join_group_by_code', {
        p_code: cleanCode,
        p_user_name: String(userName || '').trim() || null,
        p_position: position || '',
        p_photo: photo || null,
      });

      if (error) {
        return { ok: false, error: error.message || 'Não foi possível entrar no grupo.' };
      }

      savePendingInvite('');
      setPendingInviteCode('');
      clearInviteCodeFromUrl();

      if (authUser?.id) {
        await fetchAllGroupData(authUser.id);
      }
      showToast(`Bem-vindo ao ${data?.name || 'grupo'}!`, 'success');
      return { ok: true, group: data };
    },
    [authUser?.id, fetchAllGroupData, showToast]
  );

  // --- Profile & Group settings ---
  const updateProfile = useCallback(
    async ({ name, position, photo }) => {
      if (!currentUser) return;
      const cleanName = String(name || '').trim() || currentUser.name;
      const payload = {
        name: cleanName,
        position: position !== undefined ? position : currentUser.position,
        photo: photo !== undefined ? photo : currentUser.photo,
      };

      // Optimistic update
      setCurrentUser((prev) => (prev ? { ...prev, ...payload } : prev));
      setGroupMembers((prev) =>
        prev.map((m) => (m.id === currentUser.id ? { ...m, ...payload } : m))
      );

      const { error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', currentUser.id);

      if (error) {
        showToast('Erro ao salvar perfil. Tente novamente.', 'error');
        fetchAllGroupData(currentUser.id);
        return;
      }
      showToast('Perfil atualizado e sincronizado!', 'success');
    },
    [currentUser, fetchAllGroupData, showToast]
  );

  const updateGroupName = useCallback(
    async (newName) => {
      if (!currentUser || currentUser.role !== 'admin' || !currentGroup) return;
      const clean = String(newName || '').trim();
      if (!clean) return;

      setCurrentGroup((prev) => (prev ? { ...prev, name: clean } : prev));

      const { error } = await supabase
        .from('groups')
        .update({ name: clean })
        .eq('id', currentGroup.id);

      if (error) {
        showToast('Erro ao renomear grupo.', 'error');
        fetchAllGroupData(currentUser.id);
        return;
      }
      showToast(`Nome do grupo alterado para "${clean}".`, 'success');
    },
    [currentUser, currentGroup, fetchAllGroupData, showToast]
  );

  // --- Module 1: Games ---
  const addGame = useCallback(
    async ({ date, time, location, notes = '', pricePerPlayer = null }) => {
      if (!currentUser || currentUser.role !== 'admin') return null;

      const parsedPrice =
        pricePerPlayer !== null && pricePerPlayer !== '' && Number(pricePerPlayer) > 0
          ? Number(pricePerPlayer)
          : null;

      const { data: gameId, error } = await supabase.rpc('create_game_with_notifications', {
        p_date: date,
        p_time: time,
        p_location: String(location || '').trim(),
        p_notes: String(notes || '').trim(),
        p_price_per_player: parsedPrice,
      });

      if (error) {
        showToast(error.message || 'Erro ao criar jogo.', 'error');
        return null;
      }

      await fetchAllGroupData(currentUser.id);
      showToast('Jogo criado e todos os membros foram notificados!', 'success');
      return gameId;
    },
    [currentUser, fetchAllGroupData, showToast]
  );

  const deleteGame = useCallback(
    async (gameId) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      setGames((prev) => prev.filter((g) => g.id !== gameId));
      const { error } = await supabase.from('games').delete().eq('id', gameId);
      if (error) {
        showToast('Erro ao excluir jogo.', 'error');
        fetchAllGroupData(currentUser.id);
        return;
      }
      showToast('Jogo removido da agenda.', 'info');
    },
    [currentUser, fetchAllGroupData, showToast]
  );

  const updateAttendance = useCallback(
    async (gameId, status) => {
      if (!currentUser) return;
      const nowIso = new Date().toISOString();

      // Optimistic update for instant 120fps feedback
      setGames((prev) =>
        prev.map((g) => {
          if (g.id !== gameId) return g;
          const existing = g.responses?.[currentUser.id];
          return {
            ...g,
            responses: {
              ...(g.responses || {}),
              [currentUser.id]: {
                status,
                paid: existing ? Boolean(existing.paid) : false,
                updatedAt: nowIso,
              },
            },
          };
        })
      );

      const { error } = await supabase.rpc('set_game_attendance', {
        p_game_id: gameId,
        p_status: status,
      });

      if (error) {
        showToast('Erro ao atualizar presença.', 'error');
        fetchAllGroupData(currentUser.id);
      }
    },
    [currentUser, fetchAllGroupData, showToast]
  );

  // --- Module 3: Payments ---
  const togglePayment = useCallback(
    async (gameId, playerId) => {
      if (!currentUser || currentUser.role !== 'admin') return;

      // Optimistic toggle
      setGames((prev) =>
        prev.map((g) => {
          if (g.id !== gameId) return g;
          const existing = g.responses?.[playerId];
          if (!existing) return g;
          return {
            ...g,
            responses: {
              ...g.responses,
              [playerId]: { ...existing, paid: !existing.paid },
            },
          };
        })
      );

      const { error } = await supabase.rpc('toggle_game_payment', {
        p_game_id: gameId,
        p_player_id: playerId,
      });

      if (error) {
        showToast('Erro ao atualizar pagamento.', 'error');
        fetchAllGroupData(currentUser.id);
      }
    },
    [currentUser, fetchAllGroupData, showToast]
  );

  // --- Module 2: Vaquinha ---
  const addCaixinha = useCallback(
    async ({ name, target, description = '' }) => {
      if (!currentUser || currentUser.role !== 'admin' || !currentGroup) return null;

      const cleanName = String(name || '').trim();
      const { data, error } = await supabase
        .from('caixinhas')
        .insert({
          group_id: currentGroup.id,
          name: cleanName,
          description: String(description || '').trim(),
          target_amount: Number(target),
          created_by: currentUser.id,
        })
        .select('id')
        .single();

      if (error) {
        showToast('Erro ao criar caixinha.', 'error');
        return null;
      }

      await fetchAllGroupData(currentUser.id);
      showToast(`Caixinha "${cleanName}" criada!`, 'success');
      return data;
    },
    [currentUser, currentGroup, fetchAllGroupData, showToast]
  );

  const addContribution = useCallback(
    async (caixinhaId, { amount, note = '' }) => {
      if (!currentUser || currentUser.role !== 'admin') {
        return { ok: false, justCompleted: false };
      }

      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return { ok: false, justCompleted: false };
      }

      const { data, error } = await supabase.rpc('add_vaquinha_contribution', {
        p_caixinha_id: caixinhaId,
        p_amount: numericAmount,
        p_note: String(note || '').trim(),
      });

      if (error) {
        showToast(error.message || 'Erro ao registrar contribuição.', 'error');
        return { ok: false, justCompleted: false };
      }

      const justCompleted = Boolean(data?.just_completed);
      await fetchAllGroupData(currentUser.id);

      if (justCompleted) {
        showToast('Meta atingida na Vaquinha! 🎉', 'success');
      } else {
        showToast(`Contribuição de ${formatCurrency(numericAmount)} registrada!`, 'success');
      }

      return { ok: true, justCompleted };
    },
    [currentUser, fetchAllGroupData, showToast]
  );

  const deleteCaixinha = useCallback(
    async (caixinhaId) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      setCaixinhas((prev) => prev.filter((c) => c.id !== caixinhaId));
      const { error } = await supabase.from('caixinhas').delete().eq('id', caixinhaId);
      if (error) {
        showToast('Erro ao remover caixinha.', 'error');
        fetchAllGroupData(currentUser.id);
        return;
      }
      showToast('Caixinha removida.', 'info');
    },
    [currentUser, fetchAllGroupData, showToast]
  );

  // --- Notifications ---
  const markNotificationRead = useCallback(async (notificationId) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
    await supabase.from('notifications').update({ read: true }).eq('id', notificationId);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    if (!currentUser || !currentGroup) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', currentUser.id)
      .eq('group_id', currentGroup.id)
      .eq('read', false);
  }, [currentUser, currentGroup]);

  const value = useMemo(
    () => ({
      authLoading,
      authUser,
      currentUser,
      currentGroup,
      groupMembers,
      games,
      caixinhas,
      notifications,
      unreadCount,
      pendingInviteCode,
      showToast,
      signInWithGoogle,
      signUpWithEmail,
      loginWithCredentials,
      logout,
      findGroupByCode,
      createGroup,
      joinGroup,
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
      authLoading,
      authUser,
      currentUser,
      currentGroup,
      groupMembers,
      games,
      caixinhas,
      notifications,
      unreadCount,
      pendingInviteCode,
      showToast,
      signInWithGoogle,
      signUpWithEmail,
      loginWithCredentials,
      logout,
      findGroupByCode,
      createGroup,
      joinGroup,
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
