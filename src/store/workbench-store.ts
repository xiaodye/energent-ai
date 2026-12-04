import { create } from 'zustand';
import type { DetailTab } from '@/types/panel';

const MIN_PANEL_WIDTH = 340;
const MAX_PANEL_WIDTH = 960;
const DEFAULT_PANEL_WIDTH = 520;

interface WorkbenchState {
  activeConversationId: string | null;
  sidebarCollapsed: boolean;
  tabs: DetailTab[];
  activeTabId: string | null;
  panelOpen: boolean;
  panelWidth: number;
  panelMaximized: boolean;
  setActiveConversationId: (id: string | null) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  openTab: (tab: DetailTab) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  closePanel: () => void;
  togglePanelMaximized: () => void;
  setPanelWidth: (width: number) => void;
  reset: () => void;
}

const initialState = {
  activeConversationId: null as string | null,
  sidebarCollapsed: false,
  tabs: [] as DetailTab[],
  activeTabId: null as string | null,
  panelOpen: false,
  panelWidth: DEFAULT_PANEL_WIDTH,
  panelMaximized: false,
};

export const useWorkbenchStore = create<WorkbenchState>((set) => ({
  ...initialState,
  setActiveConversationId: (id) => set({ activeConversationId: id }),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  openTab: (tab) =>
    set((state) => {
      const existing = state.tabs.find((item) => item.id === tab.id);
      if (existing) {
        return {
          activeTabId: existing.id,
          panelOpen: true,
        };
      }
      return {
        tabs: [...state.tabs, tab],
        activeTabId: tab.id,
        panelOpen: true,
      };
    }),
  closeTab: (id) =>
    set((state) => {
      const idx = state.tabs.findIndex((item) => item.id === id);
      if (idx === -1) return state;
      const nextTabs = state.tabs.filter((item) => item.id !== id);
      if (nextTabs.length === 0) {
        return {
          tabs: [],
          activeTabId: null,
          panelOpen: false,
          panelMaximized: false,
        };
      }
      let nextActiveId = state.activeTabId;
      if (state.activeTabId === id) {
        const fallback = nextTabs[Math.min(idx, nextTabs.length - 1)];
        nextActiveId = fallback?.id ?? null;
      }
      return {
        tabs: nextTabs,
        activeTabId: nextActiveId,
      };
    }),
  setActiveTab: (id) => set({ activeTabId: id, panelOpen: true }),
  closePanel: () => set({ panelOpen: false, panelMaximized: false }),
  togglePanelMaximized: () =>
    set((state) => ({ panelMaximized: !state.panelMaximized })),
  setPanelWidth: (width) =>
    set({
      panelWidth: Math.min(MAX_PANEL_WIDTH, Math.max(MIN_PANEL_WIDTH, width)),
    }),
  reset: () => set({ ...initialState }),
}));
