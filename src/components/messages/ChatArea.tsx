import { Box, Flex, Text, ScrollArea } from "@radix-ui/themes";
import { MessageCircle } from "lucide-react";
import { useAppSelector } from "../../store/hooks";
import { useEffect, useMemo, useRef, useState } from "react";
import { FloatingFabs } from "./FloatingFabs";
import { MessageList } from "./MessageList";
import { ViewProvider, type ViewMode } from "./ViewContext";
import { registerNewComponents } from "./registerNewComponents";

// Register components on module load
registerNewComponents();

const EmptyState = () => (
  <Flex direction="column" align="center" justify="center" style={{ height: "100%", opacity: 0.6 }}>
    <MessageCircle size={48} color="var(--gray-8)" style={{ marginBottom: "16px" }} />
    <Text size="3" color="gray">Start a conversation</Text>
    <Text size="2" color="gray" style={{ marginTop: "8px" }}>
      Type a message below to begin chatting
    </Text>
  </Flex>
);

const getProgressKey = (messages: any[]) => {
  const last = messages[messages.length - 1];
  return last ? `${last.id}:${(last.text || '').length}` : 'none';
};

export const ChatArea = () => {
  const { messages } = useAppSelector(state => state.chat);
  const { settings } = useAppSelector(state => state.settings);
  const xrayMode = useAppSelector(state => state.ui.xrayMode);

  const scrollRootRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [pinnedToBottom, setPinnedToBottom] = useState(true);

  // Determine view mode from Redux state
  const viewMode: ViewMode = xrayMode.enabled ? 'xray' : 'normal';
  const setViewMode = () => {
    // For now, view mode changes go through Redux actions
    // This will be wired up properly later
    console.log('View mode change requested - not implemented yet');
  };

  useEffect(() => {
    const root = scrollRootRef.current;
    if (!root) return;
    const viewport = root.querySelector('[data-radix-scroll-area-viewport]') as HTMLElement | null;
    if (!viewport) return;

    let rafId: number | null = null;
    const measure = () => {
      const distanceFromBottom = viewport.scrollHeight - (viewport.scrollTop + viewport.clientHeight);
      setPinnedToBottom(distanceFromBottom < 64);
      rafId = null;
    };
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(measure);
    };
    viewport.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      viewport.removeEventListener('scroll', onScroll as EventListener);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  const lastProgressKey = useMemo(() => getProgressKey(messages), [messages]);

  useEffect(() => {
    if (!settings.appearance.autoScroll) return;
    if (!pinnedToBottom) return;
    bottomRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
  }, [lastProgressKey, settings.appearance.autoScroll, pinnedToBottom]);

  return (
    <ViewProvider mode={viewMode} setMode={setViewMode}>
      <Box style={{ 
        flex: 1,
        minHeight: 0,
        padding: "12px var(--space-page-x) 0 var(--space-page-x)",
         paddingRight: "var(--gutter-scrollbar)",
         position: 'relative',
         maxWidth: "calc(100vw - 240px)",
      }}>
        <ScrollArea ref={scrollRootRef} scrollbars="vertical" type="auto" style={{ height: "100%", overflow: "hidden" }} className="chat-scroll">
          {messages.length === 0 ? (
            <EmptyState />
          ) : (
            <MessageList messages={messages} />
          )}
          <div ref={bottomRef} />
        </ScrollArea>
        
        {/* Floating FABs */}
        <FloatingFabs bottomRef={bottomRef} pinnedToBottom={pinnedToBottom} />
      </Box>
    </ViewProvider>
  );
};
