import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { User, UserRole } from '../types';
import { ApiError, mersalApi, setAuthToken, setUnauthorizedHandler } from '../services/api';
import { clearToken, loadToken, saveToken } from '../services/session';

interface AppContextValue {
  user: User | null;
  /** Comes from the server (a user is a courier only after admin approval). */
  role: UserRole;
  isAuthenticated: boolean;
  /** True while the stored session is being restored at launch. */
  isBootstrapping: boolean;
  signIn: (token: string, user: User) => Promise<void>;
  signOut: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isBootstrapping, setBootstrapping] = useState(true);

  const signOut = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    await clearToken();
  }, []);

  const signIn = useCallback(async (token: string, nextUser: User) => {
    setAuthToken(token);
    await saveToken(token);
    setUser(nextUser);
  }, []);

  // Expired token / deleted account: drop the session.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void signOut();
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  // Restore the session on launch.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await loadToken();
        if (!token) return;
        setAuthToken(token);
        try {
          const { user: me } = await mersalApi.users.me();
          if (!cancelled) setUser(me);
        } catch (err) {
          // Only a rejected token ends the session; a network error keeps it for the next launch.
          if (err instanceof ApiError && err.status === 401) await clearToken();
          setAuthToken(null);
        }
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const updateName = useCallback(async (name: string) => {
    const { user: updated } = await mersalApi.users.updateMe({ name });
    setUser(updated);
  }, []);

  const deleteAccount = useCallback(async () => {
    await mersalApi.users.deleteMe();
    await signOut();
  }, [signOut]);

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      role: user?.role ?? 'customer',
      isAuthenticated: Boolean(user),
      isBootstrapping,
      signIn,
      signOut,
      updateName,
      deleteAccount,
    }),
    [user, isBootstrapping, signIn, signOut, updateName, deleteAccount]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
};
