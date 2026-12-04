import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { startMock } from './mock-backend.mjs';
import { App } from './App';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

async function bootstrap() {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    throw new Error('Root element #root not found');
  }

  const root = createRoot(rootEl);

  root.render(
    <div className="flex h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
      正在初始化模拟后端...
    </div>,
  );

  try {
    await startMock();
  } catch (error) {
    console.error('Failed to start mock backend:', error);
  }

  root.render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </StrictMode>,
  );
}

void bootstrap();
