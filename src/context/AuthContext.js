"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  authApi,
  clearStoredSession,
  getStoredToken,
  getStoredUser,
  setStoredSession,
} from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const syncSession = useCallback(async () => {
    const existingToken = getStoredToken();
    const cachedUser = getStoredUser();

    if (!existingToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    if (cachedUser) {
      setUser(cachedUser);
      setToken(existingToken);
    }

    try {
      const res = await authApi.getMe();
      setUser(res.data);
      setToken(existingToken);
      setStoredSession(existingToken, res.data);
    } catch {
      clearStoredSession();
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (!active) return;
      await syncSession();
    };
    init();
    return () => {
      active = false;
    };
  }, [syncSession]);

  const login = useCallback(async ({ email, password }) => {
    const res = await authApi.login({ email, password });
    setStoredSession(res.token, res.data);
    setToken(res.token);
    setUser(res.data);
    return res.data;
  }, []);

  const registerAdmin = useCallback(async ({ name, email, phone, password }) => {
    const res = await authApi.registerAdmin({ name, email, phone, password });
    setStoredSession(res.token, res.data);
    setToken(res.token);
    setUser(res.data);
    return res.data;
  }, []);

  const updateProfile = useCallback(async (updates) => {
    const res = await authApi.updateMe(updates);
    const currentToken = getStoredToken();
    setStoredSession(currentToken, res.data);
    setUser(res.data);
    return res.data;
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        registerAdmin,
        updateProfile,
        logout,
        refreshUser: syncSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
