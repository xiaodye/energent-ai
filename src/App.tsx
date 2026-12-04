import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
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
  const setActiveConversationId = useWorkbenchStore(
    (state) => state.setActiveConversationId,
  );
  const toggleSidebar = useWorkbenchStore((state) => state.toggleSidebar);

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

  const messagesQuery = useQuery({
    queryKey: ['conversation-messages', activeConversationId],
    queryFn: ({ signal }) =>
      fetchConversationMessages(activeConversationId!, { limit: 100, signal }),
    enabled: Boolean(activeConversationId),
  });

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {!sidebarCollapsed && (
        <ConversationSidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          isLoading={conversationsQuery.isLoading}
          isError={conversationsQuery.isError}
          onSelect={setActiveConversationId}
          onRetry={() => {
            void conversationsQuery.refetch();
          }}
          onCollapse={toggleSidebar}
        />
      )}

      <ChatStream
        title={activeConversation?.title ?? null}
        events={messagesQuery.data?.events ?? []}
        isLoading={
          conversationsQuery.isLoading ||
          (Boolean(activeConversationId) && messagesQuery.isLoading)
        }
        isError={messagesQuery.isError}
        sidebarCollapsed={sidebarCollapsed}
        onExpandSidebar={toggleSidebar}
        onRetry={() => {
          void messagesQuery.refetch();
        }}
      />

      <DetailSidePanel />
    </div>
  );
}

export default App;
