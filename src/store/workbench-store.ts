import { create } from 'zustand';
import type { DetailTab } from '@/types/panel';

const MIN_PANEL_WIDTH = 340;
const MAX_PANEL_WIDTH = 960;
const DEFAULT_PANEL_WIDTH = 520;
const THEME_STORAGE_KEY = 'energent_theme';
const COMPACT_STORAGE_KEY = 'energent_compact_view';

function readStoredDarkMode(): boolean {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

function readStoredCompactView(): boolean {
  try {
    const raw = window.localStorage.getItem(COMPACT_STORAGE_KEY);
    return raw === null ? true : raw !== 'false';
  } catch {
    return true;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

interface WorkbenchState {
  activeConversationId: string | null;
  sidebarCollapsed: boolean;
  compactView: boolean;
  darkMode: boolean;
  tabs: DetailTab[];
  activeTabId: string | null;
  panelOpen: boolean;
  panelWidth: number;
  panelMaximized: boolean;
  setActiveConversationId: (id: string | null) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  toggleCompactView: () => void;
  toggleDarkMode: () => void;
  openTab: (tab: DetailTab) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  closePanel: () => void;
  togglePanelMaximized: () => void;
  setPanelWidth: (width: number) => void;
  reset: () => void;
}

const defaultState = {
  activeConversationId: null as string | null,
  sidebarCollapsed: false,
  compactView: true,
  darkMode: false,
  tabs: [] as DetailTab[],
  activeTabId: null as string | null,
  panelOpen: false,
  panelWidth: DEFAULT_PANEL_WIDTH,
  panelMaximized: false,
};

export const useWorkbenchStore = create<WorkbenchState>((set) => ({
  ...defaultState,
  compactView: readStoredCompactView(),
  darkMode: readStoredDarkMode(),
  setActiveConversationId: (id) => set({ activeConversationId: id }),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  toggleCompactView: () =>
    set((state) => {
      const next = !state.compactView;
      writeStorage(COMPACT_STORAGE_KEY, String(next));
      return { compactView: next };
    }),
  toggleDarkMode: () =>
    set((state) => {
      const next = !state.darkMode;
      writeStorage(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      return { darkMode: next };
    }),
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
  reset: () => set({ ...defaultState }),
}));
