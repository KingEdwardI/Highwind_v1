import { Box, Button, Card, Flex, Text, TextArea, Badge, Code } from "@radix-ui/themes";
import * as Collapsible from '@radix-ui/react-collapsible';
import { Edit2, Save, X, ChevronDown, ChevronRight, Eye, Wrench } from "lucide-react";
import { useState } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { devUpdateMessage, type Message } from "../../store/chatSlice";
import { MessageContent } from "../messages/MessageContent";

interface MessageDetailCardProps {
  message: Message;
}

export const MessageDetailCard = ({ message }: MessageDetailCardProps) => {
  const dispatch = useAppDispatch();
  const xrayEnabled = useAppSelector(state => state.ui.xrayMode.enabled);
  const settings = useAppSelector(state => state.settings.settings);
  
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(message.text);
  const [showRaw, setShowRaw] = useState(false);
  const [showChunks, setShowChunks] = useState(false);
  const [showToolCalls, setShowToolCalls] = useState(false);
  
  const handleSaveEdit = () => {
    dispatch(devUpdateMessage({ 
      id: message.id, 
      changes: { text: editText } 
    }));
    setEditing(false);
  };
  
  const handleCancelEdit = () => {
    setEditText(message.text);
    setEditing(false);
  };
  
  const estimateTokens = (text: string): number => {
    return Math.ceil(text.length / 4);
  };

  const hasStreamData = settings.chat.storeRawChunks && 
                        message.raw && 
                        Array.isArray(message.raw) && 
                        message.raw.length > 0;

  if (!xrayEnabled) {
    // Fallback to normal message display when X-Ray is off
    return (
      <Box>
        <MessageContent text={message.text} isUser={message.isUser} />
      </Box>
    );
  }

  return (
    <Card style={{ 
      width: '95%',
      alignSelf: message.isUser ? 'flex-end' : 'flex-start',
      background: 'var(--gray-1)',
      border: '1px solid var(--gray-5)',
    }}>
      <Flex direction="column" gap="2" style={{ padding: '12px' }}>
        {/* Message Type Badge - Top Left */}
        <Badge size="1" color={message.isUser ? 'blue' : 'green'}>
          {message.isUser ? 'User' : 'Assistant'}
        </Badge>

        {/* Original Message Display */}
        <Box style={{ 
          padding: '8px 12px',
          background: 'var(--gray-2)',
          borderRadius: '4px',
          border: '1px solid var(--gray-4)'
        }}>
          {!editing ? (
            <MessageContent text={message.text} isUser={message.isUser} />
          ) : (
            <TextArea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              style={{ 
                width: '100%',
                fontFamily: 'var(--font-family)',
                fontSize: '14px',
                minHeight: '60px'
              }}
              rows={3}
            />
          )}
        </Box>

        {/* Edit Button - Below Message, Right Aligned */}
        <Flex justify="end">
          {editing ? (
            <Flex gap="1">
              <Button size="1" onClick={handleSaveEdit}>
                <Save size={12} />
              </Button>
              <Button size="1" variant="soft" onClick={handleCancelEdit}>
                <X size={12} />
              </Button>
            </Flex>
          ) : (
            <Button size="1" variant="ghost" onClick={() => setEditing(true)}>
              <Edit2 size={12} />
              Edit
            </Button>
          )}
        </Flex>

        {/* Raw Message Display (Assistant only) */}
        {!message.isUser && (
          <Box>
            <Button
              size="1"
              variant="ghost"
              onClick={() => setShowRaw(!showRaw)}
              style={{ marginBottom: '4px' }}
            >
              <Flex align="center" gap="1">
                {showRaw ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                <Eye size={12} />
                <Text size="1">Raw</Text>
              </Flex>
            </Button>
            
            <Collapsible.Root open={showRaw}>
              <Collapsible.Content>
                <Box style={{ 
                  background: 'var(--gray-2)',
                  padding: '8px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  fontFamily: 'var(--font-family)',
                  border: '1px solid var(--gray-4)',
                  whiteSpace: 'pre-wrap'
                }}>
                  {message.text}
                </Box>
              </Collapsible.Content>
            </Collapsible.Root>
          </Box>
        )}

        {/* Detected Tool Calls (Assistant only) */}
        {!message.isUser && Array.isArray(message.toolCalls) && message.toolCalls.length > 0 && (
          <Box>
            <Button
              size="1"
              variant="ghost"
              onClick={() => setShowToolCalls(!showToolCalls)}
              style={{ marginBottom: '4px' }}
            >
              <Flex align="center" gap="1">
                {showToolCalls ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                <Wrench size={12} />
                <Text size="1">Tool Calls ({message.toolCalls.length})</Text>
              </Flex>
            </Button>

            <Collapsible.Root open={showToolCalls}>
              <Collapsible.Content>
                <Flex direction="column" gap="2">
                  {message.toolCalls.map((call, idx) => (
                    <Box key={`${message.id}-toolcall-${idx}`} style={{ 
                      background: 'var(--gray-2)',
                      padding: '8px',
                      borderRadius: '4px',
                      border: '1px solid var(--gray-4)'
                    }}>
                      <Flex align="center" gap="2" style={{ marginBottom: '6px' }}>
                        <Badge size="1" color="gray">{idx + 1}</Badge>
                        <Text size="1" weight="bold" style={{ fontFamily: 'monospace' }}>{(call as any).name}</Text>
                        {('format' in (call as any)) && (call as any).format && (
                          <Badge size="1" variant="soft">{(call as any).format as string}</Badge>
                        )}
                      </Flex>
                      <Text size="1" color="gray" style={{ marginBottom: '4px' }}>Arguments</Text>
                      <Code
                        size="1"
                        style={{
                          display: 'block',
                          padding: '6px',
                          borderRadius: '4px',
                          background: 'var(--gray-3)',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                          fontSize: '11px',
                          lineHeight: 1.4
                        }}
                      >
                        {typeof (call as any).args === 'object' && (call as any).args !== null 
                          ? JSON.stringify((call as any).args, null, 2) 
                          : String((call as any).args)}
                      </Code>
                      <Text size="1" color="gray" style={{ marginTop: '6px', marginBottom: '4px' }}>Raw</Text>
                      <Code
                        size="1"
                        style={{
                          display: 'block',
                          padding: '6px',
                          borderRadius: '4px',
                          background: 'var(--gray-3)',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                          fontSize: '11px',
                          lineHeight: 1.4
                        }}
                      >
                        {(() => {
                          const raw = (call as any).raw;
                          if (typeof raw === 'string') return raw;
                          try { return JSON.stringify(raw, null, 2); } catch { return String(raw); }
                        })()}
                      </Code>
                    </Box>
                  ))}
                </Flex>
              </Collapsible.Content>
            </Collapsible.Root>
          </Box>
        )}

        <Box style={{ 
          background: 'var(--gray-2)',
          padding: '8px',
          borderRadius: '4px',
          fontSize: '12px'
        }}>
          <Text size="2" weight="bold" style={{ marginBottom: '8px', display: 'block' }}>
            Message Details
          </Text>
          
          <Box style={{ 
            display: 'grid',
            gridTemplateColumns: 'auto auto auto auto', // 4 columns: label, value, blank, blank
            gap: '4px 12px',
            alignItems: 'center',
            maxWidth: '400px' // Contain the details to a reasonable width
          }}>
            <Text color="gray" size="1">ID:</Text>
              <Badge size="1">{message.id}</Badge>
            <Box></Box>
            <Box></Box>
            
            <Text color="gray" size="1">Type:</Text>
            <Text size="1">{message.kind || 'chat'}</Text>
            <Box></Box>
            <Box></Box>
            
            {message.model ? (
              <>
                <Text color="gray" size="1">Model:</Text>
                <Badge size="1">{message.model}</Badge>
                <Box></Box>
                <Box></Box>
              </>
            ) : null}
            
            <Text color="gray" size="1">Timestamp:</Text>
            <Code size="1">{new Date(message.timestamp).toLocaleTimeString()}</Code>
            <Box></Box>
            <Box></Box>
            
            <Text color="gray" size="1">Status:</Text>
            <Badge size="1" color={
              message.status === 'sent' ? 'green' : 
              message.status === 'failed' ? 'red' : 'orange'
            }>
              {message.status || 'sent'}
            </Badge>
            <Box></Box>
            <Box></Box>
            
            <Text color="gray" size="1">Tokens:</Text>
            <Text size="1">{message.tokens || `~${estimateTokens(message.text)} (est)`}</Text>
            <Box></Box>
            <Box></Box>
            
            {message.responseTime ? (
              <>
                <Text color="gray" size="1">Response Time:</Text>
                <Text size="1">{message.responseTime}ms</Text>
                <Box></Box>
                <Box></Box>
              </>
            ) : null}
          </Box>
        </Box>

        {/* Raw Chunks Section (if stream logging is on) */}
        {hasStreamData ? (
          <Box>
            <Button
              size="1"
              variant="ghost"
              onClick={() => setShowChunks(!showChunks)}
              style={{ marginBottom: '4px' }}
            >
              <Flex align="center" gap="1">
                {showChunks ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                <Text size="1">Raw Chunks ({message.raw!.length})</Text>
              </Flex>
            </Button>
            
            <Collapsible.Root open={showChunks}>
              <Collapsible.Content>
                <Box style={{ 
                  background: 'var(--gray-2)',
                  padding: '8px',
                  borderRadius: '4px',
                  maxHeight: '300px',
                  overflow: 'auto',
                  fontSize: '10px',
                  fontFamily: 'var(--font-family)',
                  border: '1px solid var(--gray-4)'
                }}>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                    {JSON.stringify(message.raw, null, 2)}
                  </pre>
                </Box>
              </Collapsible.Content>
            </Collapsible.Root>
          </Box>
        ) : null}

        {/* Error Details (if failed) */}
        {message.status === 'failed' && message.errorDetails ? (
          <Box style={{ 
            background: 'var(--red-2)',
            padding: '8px',
            borderRadius: '4px',
            border: '1px solid var(--red-6)'
          }}>
            <Text size="2" weight="bold" color="red" style={{ marginBottom: '4px', display: 'block' }}>
              Error Details
            </Text>
            <Box style={{ 
              fontSize: '11px',
              fontFamily: 'var(--font-family)'
            }}>
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                {typeof message.errorDetails === 'string' 
                  ? message.errorDetails 
                  : JSON.stringify(message.errorDetails, null, 2)}
              </pre>
            </Box>
          </Box>
        ) : null}
      </Flex>
    </Card>
  );
};
