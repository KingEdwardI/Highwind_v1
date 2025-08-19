import { Box, Flex, Text, Spinner, ScrollArea } from "@radix-ui/themes";
import { JsonViewer } from "@textea/json-viewer";
import { MessageCircle, ArrowDown } from "lucide-react";
import { useAppSelector } from "../store/hooks";
import { useEffect, useMemo, useRef, useState } from "react";

const ChatArea = () => {
  const { messages } = useAppSelector(state => state.chat);
  const { settings } = useAppSelector(state => state.settings);

  const scrollRootRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [pinnedToBottom, setPinnedToBottom] = useState(true);

  // Track whether user is near bottom to decide auto-scroll behavior
  useEffect(() => {
    const root = scrollRootRef.current;
    if (!root) return;
    const viewport = root.querySelector('[data-radix-scroll-area-viewport]') as HTMLElement | null;
    if (!viewport) return;

    const onScroll = () => {
      const distanceFromBottom = viewport.scrollHeight - (viewport.scrollTop + viewport.clientHeight);
      setPinnedToBottom(distanceFromBottom < 64);
    };
    viewport.addEventListener('scroll', onScroll);
    // Initialize pinned state
    onScroll();
    return () => viewport.removeEventListener('scroll', onScroll);
  }, []);

  // Compose a lightweight key for the last message so we scroll during streaming
  const lastProgressKey = useMemo(() => {
    const last = messages[messages.length - 1];
    return last ? `${last.id}:${(last.text || '').length}` : 'none';
  }, [messages]);

  useEffect(() => {
    if (!settings.appearance.autoScroll) return;
    if (!pinnedToBottom) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [lastProgressKey, settings.appearance.autoScroll, pinnedToBottom]);

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const formatModelName = (model: string) => {
    // Convert model names to display format (e.g., "llama2" -> "Llama2")
    return model.charAt(0).toUpperCase() + model.slice(1);
  };

  return (
    <Box style={{ 
      flex: 1,
      minHeight: 0,
      padding: "0 16px",
      position: 'relative'
    }}>
      <ScrollArea ref={scrollRootRef} scrollbars="vertical" type="auto" style={{ height: "100%", paddingRight: "var(--gutter-scrollbar)" }} className="chat-scroll">
        {messages.length === 0 ? (
          <Flex direction="column" align="center" justify="center" style={{ height: "100%", opacity: 0.6 }}>
            <MessageCircle size={48} color="var(--gray-8)" style={{ marginBottom: "16px" }} />
            <Text size="3" color="gray">Start a conversation</Text>
            <Text size="2" color="gray" style={{ marginTop: "8px" }}>
              Type a message below to begin chatting
            </Text>
          </Flex>
        ) : (
          <Flex direction="column" gap="3">
            {messages.map((msg) => (
              <Flex 
                key={msg.id} 
                direction="column"
                align={msg.isUser ? "end" : "start"}
                style={{ width: "100%" }}
              >
                {/* Timestamp and model name row */}
                {settings.appearance.showTimestamps && (
                  <Flex 
                    align="center" 
                    gap="2" 
                    style={{ 
                      marginBottom: "4px",
                      opacity: 0.7 
                    }}
                  >
                    {!msg.isUser && msg.model && (
                      <Text size="1" color="gray">
                        {formatModelName(msg.model)}
                      </Text>
                    )}
                    <Text size="1" color="gray">
                      {formatTimestamp(msg.timestamp)}
                    </Text>
                  </Flex>
                )}
                
                {/* Message bubble */}
                <Box style={{
                  maxWidth: "70%",
                  padding: "12px 16px",
                  borderRadius: "12px",
                  backgroundColor: msg.isUser ? "var(--accent-9)" : "var(--gray-4)",
                  color: msg.isUser ? "var(--accent-contrast)" : "var(--gray-12)"
                }}>
                  {(!msg.isUser && msg.status === 'sending' && (!msg.text || msg.text.length === 0)) ? (
                    <Flex align="center" gap="2">
                      <Spinner size="1" />
                      <Text size="2" color="gray">Thinking…</Text>
                    </Flex>
                  ) : (
                    <Text size="2">{msg.text}</Text>
                  )}
                  {(!msg.isUser && msg.status === 'sending' && msg.text && msg.text.length > 0) && (
                    <Text size="2" color="gray" style={{ opacity: 0.6, marginLeft: 4 }}>▌</Text>
                  )}

                  {!msg.isUser && Array.isArray(msg.raw) && msg.raw.length > 0 && (
                    <details style={{ marginTop: 8 }}>
                      <summary style={{ cursor: 'pointer' }}>
                        <Text size="1" color="gray">View raw JSON</Text>
                      </summary>
                      <Box style={{ 
                        marginTop: 8, 
                        backgroundColor: 'var(--gray-2)', 
                        border: '1px solid var(--gray-6)',
                        borderRadius: 8, 
                        padding: 8 
                      }}>
                        <JsonViewer 
                          value={msg.raw as unknown}
                          theme="dark"
                          defaultInspectDepth={0}
                          indentWidth={2}
                          enableClipboard={false}
                          displayDataTypes={false}
                          style={{ fontSize: 12, lineHeight: 1.35, fontFamily: 'Fira Code, SF Mono, Monaco, Cascadia Code, Roboto Mono, monospace' }}
                        />
                      </Box>
                    </details>
                  )}
                </Box>
              </Flex>
            ))}
            <div ref={bottomRef} />
          </Flex>
        )}
      </ScrollArea>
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
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '8px 10px', borderRadius: 999,
            backgroundColor: 'color-mix(in oklab, var(--gray-3) 80%, transparent)',
            color: 'var(--gray-12)',
            border: '1px solid var(--gray-6)', cursor: 'pointer',
            boxShadow: '0 6px 18px rgba(0,0,0,0.35)'
          }}
        >
          <ArrowDown size={14} />
          <span style={{ fontSize: 12 }}>Jump to latest</span>
        </button>
      </Box>
    </Box>
  );
};

export { ChatArea };
