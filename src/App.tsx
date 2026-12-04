import { useCallback, useEffect, useMemo } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchConversationMessages, fetchConversations } from '@/api/client';
import { useWorkbenchStore } from '@/store/workbench-store';
import { ConversationSidebar } from '@/components/sidebar/ConversationSidebar';
import { ChatStream } from '@/components/chat/ChatStream';
import { DetailSidePanel } from '@/components/panel/DetailSidePanel';

export function App() {
  const activeConversationId = useWorkbenchStore(
    (state) => state.activeConversationId,
  );
  const sidebarCollapsed = useWorkbenchStore((state) => state.sidebarCollapsed);
  const darkMode = useWorkbenchStore((state) => state.darkMode);
  const setActiveConversationId = useWorkbenchStore(
    (state) => state.setActiveConversationId,
  );
  const setSidebarCollapsed = useWorkbenchStore(
    (state) => state.setSidebarCollapsed,
  );
  const toggleSidebar = useWorkbenchStore((state) => state.toggleSidebar);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const handleSelectConversation = useCallback(
    (id: string) => {
      setActiveConversationId(id);
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setSidebarCollapsed(true);
      }
    },
    [setActiveConversationId, setSidebarCollapsed],
  );

  const conversationsQuery = useQuery({
    queryKey: ['conversations'],
    queryFn: ({ signal }) => fetchConversations(signal),
  });

  const conversations = conversationsQuery.data ?? [];
  const firstConversationId = conversations[0]?.id ?? null;

  useEffect(() => {
    if (!activeConversationId && firstConversationId) {
      setActiveConversationId(firstConversationId);
    }
  }, [activeConversationId, firstConversationId, setActiveConversationId]);

  const activeConversation =
    conversations.find((item) => item.id === activeConversationId) ?? null;

  const messagesQuery = useInfiniteQuery({
    queryKey: ['conversation-messages', activeConversationId],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      fetchConversationMessages(activeConversationId!, {
        limit: 100,
        cursor: pageParam,
        signal,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.has_more && lastPage.next_cursor
        ? lastPage.next_cursor
        : undefined,
    enabled: Boolean(activeConversationId),
  });

  // Reverse pages because page 0 is the newest slice and next_cursor paginates backward into older history
  const chronologicalEvents = useMemo(() => {
    const pages = messagesQuery.data?.pages ?? [];
    return [...pages].reverse().flatMap((page) => page.events);
  }, [messagesQuery.data?.pages]);

  const { fetchNextPage, hasNextPage, isFetchingNextPage } = messagesQuery;

  const handleLoadOlder = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  // If a pagination window returned 0 visible events but more older history exists, keep advancing automatically
  const lastFetchedPage =
    messagesQuery.data?.pages[messagesQuery.data.pages.length - 1];
  useEffect(() => {
    if (
      lastFetchedPage &&
      lastFetchedPage.events.length === 0 &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      void fetchNextPage();
    }
  }, [lastFetchedPage, hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {!sidebarCollapsed && (
        <ConversationSidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          isLoading={conversationsQuery.isLoading}
          isError={conversationsQuery.isError}
          onSelect={handleSelectConversation}
          onRetry={() => {
            void conversationsQuery.refetch();
          }}
          onCollapse={toggleSidebar}
        />
      )}

      <ChatStream
        conversationId={activeConversationId}
        title={activeConversation?.title ?? null}
        events={chronologicalEvents}
        isLoading={
          conversationsQuery.isLoading ||
          (Boolean(activeConversationId) && messagesQuery.isLoading)
        }
        isError={messagesQuery.isError}
        hasMoreOlder={Boolean(hasNextPage)}
        isFetchingOlder={isFetchingNextPage}
        sidebarCollapsed={sidebarCollapsed}
        onExpandSidebar={toggleSidebar}
        onRetry={() => {
          void messagesQuery.refetch();
        }}
        onLoadOlder={handleLoadOlder}
      />

      <DetailSidePanel />
    </div>
  );
}

export default App;
