import { create } from 'zustand';
import { persist } from 'zustand/middleware';
export const useUIStore = create(persist((set) => ({
 isDark: typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches,
 sidebarOpen: true,
 toggleDark: () => set(state => ({isDark: !state.isDark})),
 toggleSidebar: () => set(state => ({sidebarOpen: !state.sidebarOpen})),
}), {name:'lms-theme',partialize:state=>({isDark:state.isDark})}));
