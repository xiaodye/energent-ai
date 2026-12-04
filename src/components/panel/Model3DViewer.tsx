import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  AlertCircle,
  Box,
  Download,
  Grid3x3,
  Loader2,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type {
  LoadedModel3D,
  Model3DLoader,
  Model3DViewportComponent,
} from '@/lib/model-3d';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

const LazyModel3DCanvas = lazy(() => import('./Model3DCanvas'));

const defaultModel3DLoader: Model3DLoader = async (url, fileName, signal) => {
  const { loadModel3D } = await import('@/lib/model-3d-loader');
  return loadModel3D(url, fileName, signal);
};

interface ViewportErrorBoundaryProps {
  url: string;
  fileName: string;
  children: ReactNode;
}

interface ViewportErrorBoundaryState {
  hasError: boolean;
}

class ViewportErrorBoundary extends Component<
  ViewportErrorBoundaryProps,
  ViewportErrorBoundaryState
> {
  override state: ViewportErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ViewportErrorBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3 bg-slate-100 p-6 text-center text-slate-700 dark:bg-slate-900 dark:text-slate-200">
          <AlertCircle className="h-7 w-7 text-amber-500" />
          <p className="text-sm font-medium">WebGL 3D 渲染初始化失败</p>
          <p className="max-w-xs text-xs text-slate-500 dark:text-slate-400">
            当前浏览器环境可能不支持 WebGL，你可以直接下载原文件查看。
          </p>
          <a
            href={this.props.url}
            download={this.props.fileName}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            下载原文件
          </a>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface Model3DViewerProps {
  url: string;
  fileName: string;
  darkMode?: boolean;
  loader?: Model3DLoader;
  ViewportComponent?: Model3DViewportComponent;
}

export function Model3DViewer({
  url,
  fileName,
  darkMode = false,
  loader = defaultModel3DLoader,
  ViewportComponent,
}: Model3DViewerProps) {
  const [model, setModel] = useState<LoadedModel3D | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let loadedModel: LoadedModel3D | null = null;
    setLoading(true);
    setError(null);
    setModel(null);

    loader(url, fileName, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) {
          result.dispose();
          return;
        }
        loadedModel = result;
        setModel(result);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : '无法解析 3D 模型');
        setLoading(false);
      });

    return () => {
      controller.abort();
      loadedModel?.dispose();
    };
  }, [url, fileName, attempt, loader]);

  const ActiveViewport = ViewportComponent ?? LazyModel3DCanvas;

  return (
    <div className="relative flex h-full w-full flex-col bg-slate-200 dark:bg-slate-900">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/95 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-200">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="重置视角"
            title="重置视角"
            disabled={!model}
            onClick={() => setResetSignal((prev) => prev + 1)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>重置视角</span>
          </button>

          <button
            type="button"
            aria-label="网格与坐标轴"
            aria-pressed={showGrid}
            title="切换网格与坐标轴"
            disabled={!model}
            onClick={() => setShowGrid((prev) => !prev)}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
              showGrid
                ? 'border-blue-500/70 bg-blue-50 text-blue-700 dark:bg-blue-600/25 dark:text-blue-200'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700',
            )}
          >
            <Grid3x3 className="h-3.5 w-3.5" />
            <span>网格</span>
          </button>

          <button
            type="button"
            aria-label="线框模式"
            aria-pressed={wireframe}
            title="切换线框模式"
            disabled={!model}
            onClick={() => setWireframe((prev) => !prev)}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
              wireframe
                ? 'border-blue-500/70 bg-blue-50 text-blue-700 dark:bg-blue-600/25 dark:text-blue-200'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700',
            )}
          >
            <Box className="h-3.5 w-3.5" />
            <span>线框</span>
          </button>
        </div>

        {model && (
          <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {model.meshCount} 个网格 · {model.triangleCount.toLocaleString()} 面
          </div>
        )}
      </div>

      <div className="relative min-h-0 flex-1">
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
            <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
            <span>正在解析 3D 模型（{fileName}）...</span>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center"
          >
            <AlertCircle className="h-7 w-7 text-red-500 dark:text-red-400" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                3D 模型加载失败
              </p>
              <p className="max-w-xs text-xs text-slate-500 dark:text-slate-400">
                {error}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAttempt((prev) => prev + 1)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                重试
              </Button>
              <a
                href={url}
                download={fileName}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Download className="h-3.5 w-3.5" />
                下载原文件
              </a>
            </div>
          </div>
        ) : model ? (
          <ViewportErrorBoundary url={url} fileName={fileName}>
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
                  <span>正在初始化 3D 视口...</span>
                </div>
              }
            >
              <ActiveViewport
                model={model}
                showGrid={showGrid}
                wireframe={wireframe}
                resetSignal={resetSignal}
                darkMode={darkMode}
              />
            </Suspense>
          </ViewportErrorBoundary>
        ) : null}

        {model && (
          <div className="pointer-events-none absolute right-3 bottom-2.5 rounded-md bg-white/80 px-2 py-1 text-[10px] text-slate-600 backdrop-blur-xs dark:bg-slate-950/70 dark:text-slate-400">
            左键旋转 · 右键平移 · 滚轮缩放
          </div>
        )}
      </div>
    </div>
  );
}
