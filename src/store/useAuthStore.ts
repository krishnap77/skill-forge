import { create } from 'zustand';
import { UserProfile } from '@/types/auth';

export const AUTH_STORAGE_KEY = 'skillforge_auth_user';

interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  isLoading: boolean;
  error: string | null;
  setUser: (user: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  isLoading: true,
  error: null,
  setUser: (user) => {
    if (typeof window !== 'undefined') {
      try {
        if (user) {
          localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
        } else {
          localStorage.removeItem(AUTH_STORAGE_KEY);
        }
      } catch {
        // Ignore storage errors
      }
    }
    set({ user, loading: false, isLoading: false, error: null });
  },
  setLoading: (loading) => set({ loading, isLoading: loading }),
  setError: (error) => set({ error, loading: false, isLoading: false }),
}));