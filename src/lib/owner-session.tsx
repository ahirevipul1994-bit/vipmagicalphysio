import { createContext, useEffect, useState, type ReactNode } from 'react';
import { AUTH_EVENTS, getUser, handleAuthCallback, onAuthChange, type User } from '@netlify/identity';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { ClinicApiError, isOwner } from './business';

type AuthState = { status: 'loading' | 'out' | 'owner' | 'notOwner' | 'unavailable'; email?: string; invite?: string; callbackFailed?: boolean };
export const AuthCtx = createContext<AuthState>({ status: 'loading' });

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    let initializing = true;
    let generation = 0;
    let previousUser = '';
    const sync = async (user: User | null) => {
      const current = ++generation;
      if (previousUser && previousUser !== user?.id) queryClient.clear();
      previousUser = user?.id ?? '';
      if (!user) { setState({ status: 'out' }); return; }
      try {
        const allowed = await isOwner();
        if (alive && current === generation) setState({ status: allowed ? 'owner' : 'notOwner', email: user.email });
      } catch (error) {
        if (!alive || current !== generation) return;
        const status = error instanceof ClinicApiError ? error.status : 0;
        if (status === 401 || status === 403) queryClient.clear();
        setState({ status: status === 401 ? 'out' : status === 403 ? 'notOwner' : 'unavailable', email: user.email });
      }
    };
    const unsubscribe = onAuthChange((event, user) => {
      if (initializing) return;
      if (event === AUTH_EVENTS.RECOVERY) navigate('/admin/reset', { replace: true });
      void sync(user);
    });

    void (async () => {
      try {
        const callback = /(?:^#|&)(?:access_token|confirmation_token|recovery_token|invite_token|email_change_token)=/.test(window.location.hash)
          ? await handleAuthCallback() : null;
        if (!alive) return;
        if (callback?.type === 'invite' && callback.token) {
          navigate('/admin/reset', { replace: true });
          setState({ status: 'out', invite: callback.token });
        } else {
          if (callback?.type === 'recovery') navigate('/admin/reset', { replace: true });
          const user = callback?.user ?? await getUser();
          if (alive) await sync(user);
        }
      } catch {
        if (!alive) return;
        navigate('/admin', { replace: true });
        setState({ status: 'out', callbackFailed: true });
      } finally {
        initializing = false;
      }
    })();
    return () => { alive = false; unsubscribe(); };
  }, [navigate, queryClient]);

  return <AuthCtx.Provider value={state}>{children}</AuthCtx.Provider>;
}
