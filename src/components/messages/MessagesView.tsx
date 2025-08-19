import { Box, Flex, Text, Spinner, ScrollArea } from "@radix-ui/themes";
import { MessageCircle } from "lucide-react";
import { useAppSelector } from "../../store/hooks";
import { useEffect, useMemo, useRef, useState } from "react";
import { MessageContent } from "./MessageContent";
import { MessageBubble, getVariantFromMessage } from "./MessageBubble";
import { ErrorDetailsPanel } from "./ErrorDetailsPanel";
import { RawJsonPanel } from "./RawJsonPanel";
import { StreamingCaret } from "./StreamingCaret";
import { Message } from "../../store/chatSlice";
import { MessageMeta } from "./MessageMeta";

const EmptyState = () => (
  <Flex direction="column" align="center" justify="center" style={{ height: "100%", opacity: 0.6 }}>
    <MessageCircle size={48} color="var(--gray-8)" style={{ marginBottom: "16px" }} />
    <Text size="3" color="gray">Start a conversation</Text>
    <Text size="2" color="gray" style={{ marginTop: "8px" }}>
      Type a message below to begin chatting
    </Text>
  </Flex>
);

const getProgressKey = (messages: Message[]) => {
  const last = messages[messages.length - 1];
  return last ? `${last.id}:${(last.text || '').length}` : 'none';
};

const MessagesView = () => {
  const { messages } = useAppSelector(state => state.chat);
  const { settings } = useAppSelector(state => state.settings);

  const scrollRootRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [pinnedToBottom, setPinnedToBottom] = useState(true);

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
    <Box style={{ 
      flex: 1,
      minHeight: 0,
      padding: "12px var(--space-page-x) 0 var(--space-page-x)",
      position: 'relative'
    }}>
      <ScrollArea ref={scrollRootRef} scrollbars="vertical" type="auto" style={{ height: "100%", paddingRight: "var(--gutter-scrollbar)" }} className="chat-scroll">
        {messages.length === 0 ? (
          <EmptyState />
        ) : (
          <Flex direction="column" gap="3">
            {messages.map((msg) => (
              <Flex 
                key={msg.id} 
                direction="column"
                align={msg.isUser ? "end" : "start"}
                style={{ width: "100%" }}
              >
                <MessageMeta 
                  showTimestamps={settings.appearance.showTimestamps}
                  isUser={msg.isUser}
                  timestamp={msg.timestamp}
                  model={msg.model}
                  kind={msg.kind}
                />

                <MessageBubble variant={getVariantFromMessage(msg)} status={msg.status}>
                  {(!msg.isUser && msg.status === 'failed') && (
                    <Flex align="center" gap="2" style={{ marginBottom: 6, color: 'var(--red-11)' }}>
                      <Text size="1" style={{ color: 'var(--red-11)' }}>Delivery failed</Text>
                    </Flex>
                  )}
                  {(!msg.isUser && msg.status === 'sending' && (!msg.text || msg.text.length === 0)) ? (
                    <Flex align="center" gap="2">
                      <Spinner size="1" />
                      <Text size="2" color="gray">{(msg.kind === 'tool' || (msg.model?.startsWith('tool:') ?? false)) ? 'Running tool…' : 'Thinking…'}</Text>
                    </Flex>
                  ) : (
                    <MessageContent text={msg.text} isUser={msg.isUser} />
                  )}
                  {(!msg.isUser && msg.status === 'sending' && msg.text && msg.text.length > 0) && (
                    <StreamingCaret />
                  )}

                  {!msg.isUser && msg.status === 'failed' && !!msg.errorDetails && (
                    <ErrorDetailsPanel details={msg.errorDetails} />
                  )}

                  {!msg.isUser && Array.isArray(msg.raw) && msg.raw.length > 0 && (
                    <RawJsonPanel value={msg.raw} />
                  )}
                </MessageBubble>
              </Flex>
            ))}
            <div ref={bottomRef} />
          </Flex>
        )}
      </ScrollArea>
      {/* FAB */}
      {/* Reuse the previous styling logic; export a FAB if we need it reusable */}
      <Box
        style={{
          position: 'absolute',
          right: 'calc(var(--gutter-scrollbar) + 12px)',
          bottom: 12,
          transition: 'opacity 160ms ease',
          opacity: pinnedToBottom ? 0 : 0.9,
          pointerEvents: pinnedToBottom ? 'none' : 'auto',
          zIndex: 'var(--z-fab)'
        }}
      >
        <button
          aria-label="Scroll to latest"
          onClick={() => bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })}
          style={{ 
            borderRadius: 999, 
            boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
            padding: 8,
            background: 'var(--gray-4)',
            color: 'var(--gray-12)',
            border: '1px solid var(--gray-6)'
          }}
        >
          <span style={{ fontSize: 12 }}>Jump to latest</span>
        </button>
      </Box>
    </Box>
  );
};

export { MessagesView };


