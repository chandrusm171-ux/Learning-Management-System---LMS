import { create } from 'zustand';
import { queryClient } from '@/lib/queryClient';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setAuth: (user, token) => { if(get().user?._id!==user?._id)queryClient.clear();set({ user, token, isAuthenticated: true }); },
      updateUser: (updates) => set((state) => ({ user: { ...state.user, ...updates } })),
      logout: () => { queryClient.clear();set({ user: null, token: null, isAuthenticated: false }); },
      isAdmin: () => get().user?.role === 'admin',
      isInstructor: () => get().user?.role === 'instructor',
      isStudent: () => get().user?.role === 'student',
    }),
    { name: 'lms-auth', merge:(saved,current)=>({...current,...saved,isAuthenticated:Boolean(saved?.token)}), partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: Boolean(state.token) }) }
  )
);
