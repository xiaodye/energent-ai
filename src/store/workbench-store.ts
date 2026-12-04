import { create } from 'zustand';

interface WorkbenchState {
  activeConversationId: string | null;
  sidebarCollapsed: boolean;
  setActiveConversationId: (id: string | null) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  reset: () => void;
}

const initialState = {
  activeConversationId: null as string | null,
  sidebarCollapsed: false,
};

export const useWorkbenchStore = create<WorkbenchState>((set) => ({
  ...initialState,
  setActiveConversationId: (id) => set({ activeConversationId: id }),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  reset: () => set({ ...initialState }),
}));
