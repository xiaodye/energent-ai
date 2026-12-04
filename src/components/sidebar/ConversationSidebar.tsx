import { useMemo, useState } from 'react';
import {
  AlertCircle,
  EyeOff,
  MessageSquare,
  Moon,
  PanelLeftClose,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { ConversationSummary } from '@/types/api';
import { useWorkbenchStore } from '@/store/workbench-store';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/cn';

export interface ConversationSidebarProps {
  conversations: ConversationSummary[];
  activeConversationId: string | null;
  isLoading: boolean;
  isError: boolean;
  onSelect: (id: string) => void;
  onRetry: () => void;
  onCollapse: () => void;
}

function SettingSwitchRow({
  icon,
  label,
  description,
  checked,
  onToggle,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
    >
      <div className="flex min-w-0 items-start gap-2">
        <span className="mt-0.5 text-slate-500 dark:text-slate-400">{icon}</span>
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-800 dark:text-slate-100">
            {label}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500">
            {description}
          </div>
        </div>
      </div>
      <span
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700',
        )}
      >
        <span
          className={cn(
            'inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform',
            checked ? 'translate-x-4.5' : 'translate-x-1',
          )}
        />
      </span>
    </button>
  );
}

export function ConversationSidebar({
  conversations,
  activeConversationId,
  isLoading,
  isError,
  onSelect,
  onRetry,
  onCollapse,
}: ConversationSidebarProps) {
  const [query, setQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const compactView = useWorkbenchStore((state) => state.compactView);
  const darkMode = useWorkbenchStore((state) => state.darkMode);
  const toggleCompactView = useWorkbenchStore(
    (state) => state.toggleCompactView,
  );
  const toggleDarkMode = useWorkbenchStore((state) => state.toggleDarkMode);

  const filteredConversations = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return conversations;
    return conversations.filter((item) =>
      item.title.toLowerCase().includes(keyword),
    );
  }, [conversations, query]);

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onCollapse}
        className="fixed inset-0 z-20 bg-slate-950/40 backdrop-blur-[1px] lg:hidden"
      />
      <aside
        aria-label="对话侧边栏"
        className="fixed inset-y-0 left-0 z-30 flex h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-50/95 shadow-xl lg:static lg:z-auto lg:bg-slate-50/90 lg:shadow-none dark:border-slate-800 dark:bg-slate-900/95"
      >
        <div className="flex h-13 items-center justify-between border-b border-slate-200/80 px-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Energent.ai
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="收起侧边栏"
            title="收起侧边栏"
            onClick={onCollapse}
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索对话..."
              aria-label="搜索对话"
              className="h-8 w-full rounded-lg border border-slate-200 bg-white pr-2.5 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="px-3 pb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          任务对话 ({filteredConversations.length})
        </div>

        <nav aria-label="对话列表" className="flex-1 overflow-y-auto px-2 pb-3">
          {isLoading ? (
            <div className="space-y-2 px-1.5 pt-1" aria-label="正在加载对话列表">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ) : isError ? (
            <div
              role="alert"
              className="mx-1 rounded-xl border border-red-200 bg-red-50/80 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              <div className="mb-2 flex items-center gap-1.5 font-medium">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>加载对话列表失败</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="w-full"
              >
                <RefreshCw className="h-3 w-3" />
                重试
              </Button>
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-slate-400 dark:text-slate-500">
              {query.trim() ? '未找到匹配的对话' : '暂无历史对话'}
            </div>
          ) : (
            <ul className="space-y-1">
              {filteredConversations.map((conversation) => {
                const isActive = conversation.id === activeConversationId;
                return (
                  <li key={conversation.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(conversation.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'group flex w-full cursor-pointer items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                        isActive
                          ? 'bg-blue-50 font-medium text-blue-700 ring-1 ring-blue-200/80 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800/60'
                          : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800/80',
                      )}
                    >
                      <MessageSquare
                        className={cn(
                          'mt-0.5 h-3.5 w-3.5 shrink-0',
                          isActive
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500',
                        )}
                      />
                      <span className="line-clamp-2 leading-relaxed">
                        {conversation.title}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>

        <div className="relative border-t border-slate-200/80 p-2.5 dark:border-slate-800">
          {settingsOpen && (
            <div
              role="region"
              aria-label="显示设置"
              className="mb-2 space-y-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900"
            >
              <SettingSwitchRow
                icon={<EyeOff className="h-3.5 w-3.5" />}
                label="紧凑视图"
                description="隐藏工具调用与思考过程"
                checked={compactView}
                onToggle={toggleCompactView}
              />
              <SettingSwitchRow
                icon={
                  darkMode ? (
                    <Moon className="h-3.5 w-3.5" />
                  ) : (
                    <Sun className="h-3.5 w-3.5" />
                  )
                }
                label="深色模式"
                description="切换深浅色界面主题"
                checked={darkMode}
                onToggle={toggleDarkMode}
              />
            </div>
          )}

          <button
            type="button"
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen((prev) => !prev)}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Settings className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            <span>设置</span>
          </button>
        </div>
      </aside>
    </>
  );
}
