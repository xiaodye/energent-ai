import type { EventVisualization } from '@/types/api';
import type { DetailTab } from '@/types/panel';
import type { OutputFileItem } from '@/types/timeline';

export type PreviewFileCategory = 'image' | '3d' | 'text' | 'archive' | 'other';

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg']);
const MODEL_3D_EXTENSIONS = new Set([
  'step',
  'stp',
  '3mf',
  'glb',
  'gltf',
  'stl',
  'obj',
]);
const TEXT_EXTENSIONS = new Set([
  'md',
  'txt',
  'csv',
  'json',
  'py',
  'ts',
  'tsx',
  'js',
  'yaml',
  'yml',
  'log',
]);
const ARCHIVE_EXTENSIONS = new Set(['zip', 'tar', 'gz', '7z', 'rar']);

export function getFileExtension(fileName: string): string {
  const clean = fileName.split('?')[0] ?? fileName;
  const parts = clean.toLowerCase().split('.');
  return parts.length > 1 ? (parts[parts.length - 1] ?? '') : '';
}

export function classifyFileCategory(fileName: string): PreviewFileCategory {
  const ext = getFileExtension(fileName);
  if (IMAGE_EXTENSIONS.has(ext)) return 'image';
  if (MODEL_3D_EXTENSIONS.has(ext)) return '3d';
  if (TEXT_EXTENSIONS.has(ext)) return 'text';
  if (ARCHIVE_EXTENSIONS.has(ext)) return 'archive';
  return 'other';
}

export function buildFileDetailTab(file: OutputFileItem): DetailTab {
  const category = classifyFileCategory(file.fileName);
  const ext = getFileExtension(file.fileName);
  const id = `file:${file.url}`;

  if (category === 'image') {
    return {
      id,
      kind: 'image',
      title: file.fileName,
      badge: '图片',
      url: file.url,
      originalPath: file.originalPath,
    };
  }

  if (category === '3d') {
    return {
      id,
      kind: '3d',
      title: file.fileName,
      badge: ext === 'step' || ext === 'stp' ? '3D CAD' : '3D 模型',
      url: file.url,
      originalPath: file.originalPath,
    };
  }

  if (category === 'text') {
    return {
      id,
      kind: 'remote_text',
      title: file.fileName,
      badge: '文本',
      url: file.url,
      originalPath: file.originalPath,
    };
  }

  return {
    id,
    kind: 'unsupported',
    title: file.fileName,
    badge: '预览',
    url: file.url,
    originalPath: file.originalPath,
    extension: ext ? ext.toUpperCase() : 'FILE',
  };
}

export function formatVisualizationAsMarkdown(
  visualization: EventVisualization | null,
  fallbackSummary: string,
): { content: string; isCode: boolean } {
  if (!visualization) {
    return { content: fallbackSummary || '暂无详细输出内容。', isCode: false };
  }

  if (visualization.type === 'text' && typeof visualization.text === 'string') {
    return { content: visualization.text, isCode: false };
  }

  if (visualization.type === 'command') {
    const command =
      typeof visualization.command === 'string' ? visualization.command : '';
    const output =
      typeof visualization.output === 'string'
        ? visualization.output
        : typeof visualization.text === 'string'
          ? visualization.text
          : '';
    const combined = [command ? `$ ${command}` : '', output]
      .filter(Boolean)
      .join('\n\n');
    return {
      content: combined || fallbackSummary || '命令已完成，无标准输出。',
      isCode: true,
    };
  }

  return {
    content: JSON.stringify(visualization, null, 2),
    isCode: true,
  };
}

export function buildToolDetailTab(params: {
  toolUseId: string;
  label: string;
  summary: string;
  visualization: EventVisualization | null;
}): DetailTab {
  const formatted = formatVisualizationAsMarkdown(
    params.visualization,
    params.summary,
  );
  return {
    id: `tool:${params.toolUseId}`,
    kind: 'markdown',
    title: params.label,
    badge: '工具输出',
    subtitle: params.summary,
    content: formatted.content,
    isCode: formatted.isCode,
  };
}

export function buildSubagentResultTab(params: {
  callId: string;
  name: string;
  resultText: string;
}): DetailTab {
  return {
    id: `subagent:${params.callId}`,
    kind: 'markdown',
    title: params.name,
    badge: '智能体结果',
    content: params.resultText,
    isCode: false,
  };
}
