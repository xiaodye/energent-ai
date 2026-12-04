import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  AlertCircle,
  Box,
  Download,
  FileArchive,
  FileText,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import type { DetailTab } from '@/types/panel';
import { isMarkdownFile } from '@/lib/file-utils';
import { useWorkbenchStore } from '@/store/workbench-store';
import { Button } from '@/components/ui/button';
import { MarkdownContent } from '@/components/chat/MarkdownContent';
import { Model3DViewer } from '@/components/panel/Model3DViewer';
import { cn } from '@/lib/cn';

function TabKindIcon({ kind }: { kind: DetailTab['kind'] }) {
  switch (kind) {
    case 'image':
      return <ImageIcon className="h-3.5 w-3.5 shrink-0 text-blue-500" />;
    case '3d':
      return <Box className="h-3.5 w-3.5 shrink-0 text-indigo-500" />;
    case 'unsupported':
      return <FileArchive className="h-3.5 w-3.5 shrink-0 text-amber-500" />;
    default:
      return <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />;
  }
}

function RemoteTextPreview({ url, fileName }: { url: string; fileName: string }) {
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setContent(null);
    setError(null);

    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => setContent(text))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : '加载失败');
      });

    return () => controller.abort();
  }, [url]);

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-xs text-slate-500">
        <AlertCircle className="h-6 w-6 text-red-500" />
        <p>文本内容加载失败：{error}</p>
      </div>
    );
  }

  if (content === null) {
    return (
      <div className="flex h-full items-center justify-center gap-2 text-xs text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>正在加载文件内容...</span>
      </div>
    );
  }

  if (isMarkdownFile(fileName)) {
    return (
      <div className="h-full overflow-y-auto p-5">
        <MarkdownContent content={content} />
      </div>
    );
  }

  return (
    <pre className="h-full overflow-auto p-5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-800 dark:text-slate-200">
      {content}
    </pre>
  );
}

function TabBody({ tab, darkMode }: { tab: DetailTab; darkMode: boolean }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [tab.id]);

  if (tab.kind === 'image') {
    if (imgFailed) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <AlertCircle className="h-7 w-7 text-red-500" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            图片加载失败，请尝试下载原文件查看。
          </p>
          <a
            href={tab.url}
            download={tab.title}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            下载图片
          </a>
        </div>
      );
    }

    return (
      <div className="flex h-full items-center justify-center overflow-auto bg-slate-100/70 p-6 dark:bg-slate-950/60">
        <img
          src={tab.url}
          alt={tab.title}
          onError={() => setImgFailed(true)}
          className="max-h-full max-w-full rounded-xl border border-slate-200/80 bg-white object-contain shadow-xs dark:border-slate-800"
        />
      </div>
    );
  }

  if (tab.kind === 'markdown') {
    return (
      <div className="h-full overflow-y-auto p-5">
        {tab.subtitle && (
          <div className="mb-3 rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            {tab.subtitle}
          </div>
        )}
        {tab.isCode ? (
          <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-100 dark:border-slate-700 dark:bg-slate-950">
            {tab.content}
          </pre>
        ) : (
          <MarkdownContent content={tab.content} />
        )}
      </div>
    );
  }

  if (tab.kind === 'remote_text') {
    return <RemoteTextPreview url={tab.url} fileName={tab.title} />;
  }

  if (tab.kind === '3d') {
    return (
      <Model3DViewer url={tab.url} fileName={tab.title} darkMode={darkMode} />
    );
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <FileArchive className="h-7 w-7" />
      </span>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          暂不支持预览此文件格式
        </p>
        <p className="max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          无法在浏览器中直接预览 {tab.extension} 文件。你可以下载该文件后使用本地应用打开。
        </p>
      </div>
      <a
        href={tab.url}
        download={tab.title}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700"
      >
        <Download className="h-3.5 w-3.5" />
        下载文件
      </a>
    </div>
  );
}

export function DetailSidePanel() {
  const tabs = useWorkbenchStore((state) => state.tabs);
  const activeTabId = useWorkbenchStore((state) => state.activeTabId);
  const panelOpen = useWorkbenchStore((state) => state.panelOpen);
  const panelWidth = useWorkbenchStore((state) => state.panelWidth);
  const panelMaximized = useWorkbenchStore((state) => state.panelMaximized);
  const darkMode = useWorkbenchStore((state) => state.darkMode);
  const setActiveTab = useWorkbenchStore((state) => state.setActiveTab);
  const closeTab = useWorkbenchStore((state) => state.closeTab);
  const closePanel = useWorkbenchStore((state) => state.closePanel);
  const togglePanelMaximized = useWorkbenchStore(
    (state) => state.togglePanelMaximized,
  );
  const setPanelWidth = useWorkbenchStore((state) => state.setPanelWidth);

  const draggingRef = useRef(false);

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      if (!draggingRef.current) return;
      const nextWidth = window.innerWidth - event.clientX;
      setPanelWidth(nextWidth);
    }

    function handlePointerUp() {
      draggingRef.current = false;
    }

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [setPanelWidth]);

  if (!panelOpen || tabs.length === 0) {
    return null;
  }

  const activeTab =
    tabs.find((item) => item.id === activeTabId) ?? tabs[0] ?? null;

  if (!activeTab) return null;

  const downloadableUrl = 'url' in activeTab ? activeTab.url : null;

  return (
    <>
      {!panelMaximized && (
        <div
          aria-hidden="true"
          onClick={closePanel}
          className="fixed inset-0 z-20 bg-slate-950/40 backdrop-blur-[1px] lg:hidden"
        />
      )}
      <aside
        aria-label="详情预览面板"
        style={
          panelMaximized
            ? undefined
            : ({ '--panel-w': `${panelWidth}px` } as CSSProperties)
        }
        className={cn(
          'fixed inset-y-0 right-0 z-30 flex h-full w-full max-w-full shrink-0 flex-col border-l border-slate-200 bg-white shadow-2xl sm:w-[480px] lg:relative lg:z-auto lg:w-[var(--panel-w)] lg:shadow-none dark:border-slate-800 dark:bg-slate-900',
          panelMaximized &&
            'fixed inset-0 z-40 w-screen sm:w-screen lg:fixed lg:w-screen border-l-0',
        )}
      >
      {!panelMaximized && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="调整预览面板大小"
          onPointerDown={() => {
            draggingRef.current = true;
          }}
          className="absolute top-0 bottom-0 left-0 z-10 w-1.5 -translate-x-1/2 cursor-col-resize transition-colors hover:bg-blue-500/40"
        />
      )}

      <div className="flex h-13 shrink-0 items-center gap-1 border-b border-slate-200/80 bg-slate-50/80 px-2 dark:border-slate-800 dark:bg-slate-950/80">
        <div className="flex shrink-0 items-center gap-0.5 pr-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={panelMaximized ? '还原面板' : '最大化面板'}
            title={panelMaximized ? '还原面板' : '最大化面板'}
            onClick={togglePanelMaximized}
          >
            {panelMaximized ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="关闭预览面板"
            title="关闭预览面板"
            onClick={closePanel}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div
          role="tablist"
          aria-label="已打开的预览标签"
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1"
        >
          {tabs.map((tab) => {
            const isSelected = tab.id === activeTab.id;
            return (
              <div
                key={tab.id}
                className={cn(
                  'group flex max-w-44 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
                  isSelected
                    ? 'border-slate-200 bg-white font-medium text-slate-900 shadow-2xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                    : 'border-transparent text-slate-500 hover:bg-slate-200/50 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200',
                )}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left"
                >
                  <TabKindIcon kind={tab.kind} />
                  <span className="truncate">{tab.title}</span>
                </button>
                <button
                  type="button"
                  aria-label={`关闭标签 ${tab.title}`}
                  onClick={() => closeTab(tab.id)}
                  className="inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
            {activeTab.title}
          </span>
          <span className="shrink-0 rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            {activeTab.badge}
          </span>
          <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            只读
          </span>
        </div>

        {downloadableUrl && (
          <a
            href={downloadableUrl}
            download={activeTab.title}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            下载
          </a>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        <TabBody tab={activeTab} darkMode={darkMode} />
      </div>
    </aside>
    </>
  );
}
