import { memo } from 'react';
import {
  Archive,
  Box,
  Download,
  FileCode2,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';
import type { OutputFileItem } from '@/types/timeline';
import {
  buildFileDetailTab,
  classifyFileCategory,
  type PreviewFileCategory,
} from '@/lib/file-utils';
import { useWorkbenchStore } from '@/store/workbench-store';
import { CopyButton } from './CopyButton';

export interface OutputFileGridProps {
  files: OutputFileItem[];
}

function FileCategoryIcon({ category }: { category: PreviewFileCategory }) {
  switch (category) {
    case 'image':
      return (
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
          <ImageIcon className="h-5 w-5" />
        </span>
      );
    case '3d':
      return (
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
          <Box className="h-5 w-5" />
        </span>
      );
    case 'archive':
      return (
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
          <Archive className="h-5 w-5" />
        </span>
      );
    case 'text':
      return (
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
          <FileCode2 className="h-5 w-5" />
        </span>
      );
    default:
      return (
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <FileText className="h-5 w-5" />
        </span>
      );
  }
}

export const OutputFileGrid = memo(function OutputFileGrid({
  files,
}: OutputFileGridProps) {
  const openTab = useWorkbenchStore((state) => state.openTab);

  return (
    <section
      aria-label="输出文件"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3"
    >
      {files.map((file) => {
        const category = classifyFileCategory(file.fileName);

        return (
          <div
            key={file.toolUseId}
            className="group relative rounded-2xl border border-slate-200/90 bg-white transition-all hover:border-blue-300 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700/70"
          >
            <button
              type="button"
              aria-label={`预览文件 ${file.fileName}`}
              onClick={() => openTab(buildFileDetailTab(file))}
              title={file.description || file.fileName}
              className="flex w-full cursor-pointer flex-col items-center gap-2.5 px-3 pt-5 pb-4 text-center"
            >
              <FileCategoryIcon category={category} />
              <div className="w-full min-w-0">
                <div className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                  {file.fileName}
                </div>
                {file.description && (
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400 dark:text-slate-500">
                    {file.description}
                  </p>
                )}
              </div>
            </button>

            <div className="absolute top-2 right-2 flex items-center gap-0.5 rounded-lg bg-white/90 p-0.5 opacity-0 shadow-xs ring-1 ring-slate-200/80 transition-opacity group-hover:opacity-100 focus-within:opacity-100 dark:bg-slate-900/90 dark:ring-slate-700">
              <a
                href={file.url}
                download={file.fileName}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`下载 ${file.fileName}`}
                title="下载文件"
                onClick={(event) => event.stopPropagation()}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Download className="h-3.5 w-3.5" />
              </a>
              <CopyButton
                text={file.fileName}
                label={`复制文件名 ${file.fileName}`}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
});
