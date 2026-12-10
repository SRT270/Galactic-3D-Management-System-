"use client";

import * as React from "react";
import { UserProfile, UserRole, AuthState } from "./auth.types";
import { AuthService, DEMO_USERS } from "./auth.service";

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  switchUser: (email: string) => void;
  updateUserTheme: (theme: "light" | "dark" | "system") => void;
  refreshUser: () => void;
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isDemoMode] = React.useState(AuthService.isDemoModeEnabled());

  React.useEffect(() => {
    let isCurrent = true;
    const restoreSession = async () => {
      try {
        const saved = await AuthService.restoreSupabaseSession();
        if (isCurrent) setUser(saved);
      } catch (error) {
        console.error("Failed to restore the authenticated user profile:", error);
        if (isCurrent) {
          AuthService.clearLocalSession();
          setUser(null);
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    void restoreSession();
    return () => {
      isCurrent = false;
    };
  }, []);

  const login = async (email: string, password: string): Promise<UserProfile> => {
    setIsLoading(true);
    try {
      const profile = await AuthService.signIn(email, password);
      setUser(profile);
      return profile;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setIsLoading(true);
    try {
      await AuthService.signOut();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const switchUser = (email: string) => {
    if (!isDemoMode) return;
    AuthService.loadRegisteredUsers();
    const target = DEMO_USERS[email.trim().toLowerCase()];
    if (target) {
      const { passwordHash, ...profile } = target;
      AuthService.saveLocalSession(profile);
      setUser(profile);
    }
  };

  const updateUserTheme = (theme: "light" | "dark" | "system") => {
    if (user) {
      const updated = { ...user, themePreference: theme };
      setUser(updated);
      AuthService.saveLocalSession(updated);
    }
  };

  const refreshUser = React.useCallback(() => {
    const saved = AuthService.getActiveSession();
    setUser(saved);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        isDemoMode,
        login,
        logout,
        switchUser,
        updateUserTheme,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
