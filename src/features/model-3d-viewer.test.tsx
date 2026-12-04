import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { LoadedModel3D, Model3DViewportProps } from '@/lib/model-3d';
import { Model3DViewer } from '@/components/panel/Model3DViewer';

function StubViewport({
  model,
  showGrid,
  wireframe,
  resetSignal,
}: Model3DViewportProps) {
  return (
    <div
      data-testid="stub-3d-viewport"
      data-mesh-count={model.meshCount}
      data-show-grid={String(showGrid)}
      data-wireframe={String(wireframe)}
      data-reset-signal={String(resetSignal)}
    >
      3D Viewport Ready
    </div>
  );
}

describe('Model3DViewer (Ticket 05)', () => {
  it('shows loading state, renders loaded model, and toggles grid, wireframe, and reset view controls', async () => {
    const user = userEvent.setup();
    let resolveModel!: (model: LoadedModel3D) => void;
    const loader = vi.fn(
      () =>
        new Promise<LoadedModel3D>((resolve) => {
          resolveModel = resolve;
        }),
    );

    render(
      <Model3DViewer
        url="https://cdn.dev.energent.ai/cube_2000.step"
        fileName="cube_2000.step"
        loader={loader}
        ViewportComponent={StubViewport}
      />,
    );

    expect(screen.getByText(/正在解析 3D 模型/)).toBeInTheDocument();

    resolveModel({
      group: {} as LoadedModel3D['group'],
      meshCount: 3,
      triangleCount: 1200,
      targetY: 2,
      cameraDistance: 6,
      dispose: vi.fn(),
    });

    const viewport = await screen.findByTestId('stub-3d-viewport');
    expect(viewport).toHaveAttribute('data-show-grid', 'true');
    expect(viewport).toHaveAttribute('data-wireframe', 'false');
    expect(viewport).toHaveAttribute('data-reset-signal', '0');
    expect(screen.getByText(/3 个网格/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '网格与坐标轴' }));
    expect(viewport).toHaveAttribute('data-show-grid', 'false');

    await user.click(screen.getByRole('button', { name: '线框模式' }));
    expect(viewport).toHaveAttribute('data-wireframe', 'true');

    await user.click(screen.getByRole('button', { name: '重置视角' }));
    expect(viewport).toHaveAttribute('data-reset-signal', '1');
  });

  it('shows error fallback with download link and supports retry when loading fails', async () => {
    const user = userEvent.setup();
    let shouldFail = true;
    const loader = vi.fn(async (): Promise<LoadedModel3D> => {
      if (shouldFail) {
        throw new Error('STEP parse error');
      }
      return {
        group: {} as LoadedModel3D['group'],
        meshCount: 1,
        triangleCount: 12,
        targetY: 1,
        cameraDistance: 6,
        dispose: vi.fn(),
      };
    });

    render(
      <Model3DViewer
        url="https://cdn.dev.energent.ai/broken.step"
        fileName="broken.step"
        loader={loader}
        ViewportComponent={StubViewport}
      />,
    );

    expect(await screen.findByText('3D 模型加载失败')).toBeInTheDocument();
    expect(screen.getByText(/STEP parse error/)).toBeInTheDocument();
    const downloadLink = screen.getByRole('link', { name: /下载原文件/ });
    expect(downloadLink).toHaveAttribute(
      'href',
      'https://cdn.dev.energent.ai/broken.step',
    );

    shouldFail = false;
    await user.click(screen.getByRole('button', { name: '重试' }));
    expect(await screen.findByTestId('stub-3d-viewport')).toBeInTheDocument();
  });
});
