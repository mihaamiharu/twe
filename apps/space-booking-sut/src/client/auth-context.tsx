import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  apiFetch,
  getStoredToken,
  initSandboxFromUrl,
  setStoredToken,
  type NotificationItem,
  type PublicUser,
} from './api';

export interface ToastMessage {
  id: number;
  message: string;
}

interface AuthContextValue {
  user: PublicUser | null;
  token: string | null;
  loading: boolean;
  sandboxId: string | null;
  notifications: NotificationItem[];
  unreadCount: number;
  toast: ToastMessage | null;
  setSession: (token: string, user: PublicUser) => void;
  refreshUser: () => Promise<PublicUser | null>;
  refreshNotifications: () => Promise<void>;
  showToast: (message: string) => void;
  clearToast: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [sandboxId] = useState<string | null>(() => initSandboxFromUrl());
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(getStoredToken()));
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const toastSeqRef = useRef<number>(1);

  const clearToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = toastSeqRef.current++;
    setToast({ id, message });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
  }, []);

  const setSession = useCallback((nextToken: string, nextUser: PublicUser) => {
    setStoredToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setLoading(false);
  }, []);

  const refreshUser = useCallback(async (): Promise<PublicUser | null> => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const data = await apiFetch<{ user: PublicUser }>('/auth/me', { token: currentToken });
      setUser(data.user);
      setToken(currentToken);
      return data.user;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  const refreshNotifications = useCallback(async (): Promise<void> => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      const data = await apiFetch<{ items: NotificationItem[]; unreadCount: number }>(
        '/notifications',
        { token: currentToken },
      );
      setNotifications(data.items);
      setUnreadCount(data.unreadCount);
    } catch {
      // Non-fatal in header notification polling
    }
  }, []);

  useEffect(() => {
    if (token) {
      void refreshUser();
    } else {
      setLoading(false);
    }
  }, [token, refreshUser]);

  const userId = user?.id ?? null;

  useEffect(() => {
    if (userId) {
      void refreshNotifications();
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [userId, refreshNotifications]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        sandboxId,
        notifications,
        unreadCount,
        toast,
        setSession,
        refreshUser,
        refreshNotifications,
        showToast,
        clearToast,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
