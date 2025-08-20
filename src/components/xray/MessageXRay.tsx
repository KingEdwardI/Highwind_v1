import { Box, Button, Card, Flex, Text, TextArea, Badge, Code } from "@radix-ui/themes";
import { Edit2, ChevronDown, ChevronUp, Save, X, Hash } from "lucide-react";
import { useState } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { toggleMessageExpanded, type UIState } from "../../store/uiSlice";
import { devUpdateMessage, type Message } from "../../store/chatSlice";

interface MessageXRayProps {
  message: Message;
}

export const MessageXRay = ({ message }: MessageXRayProps) => {
  const dispatch = useAppDispatch();
  const isExpanded = useAppSelector((state: { ui: UIState }) => 
    state.ui.xrayMode.expandedMessages.includes(message.id)
  );
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(message.text);
  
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
    // Rough estimate: ~4 chars per token
    return Math.ceil(text.length / 4);
  };
  
  return (
    <Box 
      className="xray-message-strip"
      style={{
        borderTop: '1px solid var(--gray-4)',
        background: 'var(--gray-2)',
        padding: '4px 8px',
        fontSize: '12px',
        marginTop: '-1px', // Overlap with message bubble border
      }}
    >
      {/* Compact strip */}
      <Flex justify="between" align="center">
        <Flex align="center" gap="2">
          <Flex align="center" gap="1" style={{ color: 'var(--gray-9)' }}>
            <Hash size={10} />
            <Code size="1">{message.id}</Code>
          </Flex>
          <Text size="1" color="gray">·</Text>
          <Badge 
            size="1" 
            color={message.status === 'sent' ? 'green' : 
                  message.status === 'failed' ? 'red' : 'orange'}
          >
            {message.status || 'sent'}
          </Badge>
          <Text size="1" color="gray">·</Text>
          <Text size="1" color="gray">~{estimateTokens(message.text)} tokens</Text>
          {message.responseTime && (
            <>
              <Text size="1" color="gray">·</Text>
              <Text size="1" color="gray">{message.responseTime}ms</Text>
            </>
          )}
        </Flex>
        
        <Flex gap="1">
          <Button 
            size="1" 
            variant="ghost"
            onClick={() => setEditing(true)}
            disabled={editing}
          >
            <Edit2 size={12} />
          </Button>
          <Button 
            size="1" 
            variant="ghost"
            onClick={() => dispatch(toggleMessageExpanded(message.id))}
          >
            {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </Button>
        </Flex>
      </Flex>
      
      {/* Expanded details */}
      {isExpanded && (
        <Card style={{ marginTop: '8px', background: 'var(--gray-1)', border: '1px dashed var(--gray-6)' }}>
          <Flex direction="column" gap="3">
            <Flex direction="column" gap="2">
              <Text size="2" weight="bold">Message Details</Text>
              <Flex gap="6" align="start">
                <Box style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'auto 1fr', 
                  gap: '8px',
                  fontSize: '12px',
                  minWidth: '260px'
                }}>
                  <Text color="gray">ID:</Text>
                  <Code size="1">{message.id}</Code>
                  
                  <Text color="gray">Type:</Text>
                  <Text>{message.kind || 'chat'} ({message.isUser ? 'user' : 'assistant'})</Text>
                  
                  {message.model && (
                    <>
                      <Text color="gray">Model:</Text>
                      <Text>{message.model}</Text>
                    </>
                  )}
                  
                  <Text color="gray">Timestamp:</Text>
                  <Code size="1">{message.timestamp}</Code>
                  
                  <Text color="gray">Status:</Text>
                  <Badge size="1" color={message.status === 'sent' ? 'green' : 
                        message.status === 'failed' ? 'red' : 'orange'}>
                    {message.status || 'sent'}
                  </Badge>
                  
                  <Text color="gray">Tokens:</Text>
                  <Text>{message.tokens || `~${estimateTokens(message.text)} (est)`}</Text>
                  
                  {message.responseTime && (
                    <>
                      <Text color="gray">Response Time:</Text>
                      <Text>{message.responseTime}ms</Text>
                    </>
                  )}
                </Box>

                {message.metrics && (
                  <Box style={{ 
                    display: 'grid',
                    gridTemplateColumns: 'auto 1fr',
                    gap: '8px',
                    fontSize: '12px',
                    minWidth: '240px'
                  }}>
                    <Text color="gray">CPU:</Text>
                    <Text>{typeof message.metrics.cpuUsagePercent === 'number' ? `${message.metrics.cpuUsagePercent.toFixed(1)}%` : '-'}</Text>

                    <Text color="gray">Mem:</Text>
                    <Text>{(() => { const b = message.metrics!.memUsedBytes; if (typeof b !== 'number') return '-'; const kb=b/1024; if(kb<1024) return `${kb.toFixed(1)}KB`; const mb=kb/1024; if(mb<1024) return `${mb.toFixed(1)}MB`; const gb=mb/1024; return `${gb.toFixed(1)}GB`; })()}</Text>

                    <Text color="gray">RXΔ:</Text>
                    <Text>{(() => { const b = message.metrics!.netRxBytes; if (typeof b !== 'number') return '-'; const kb=b/1024; if(kb<1024) return `${kb.toFixed(1)}KB`; const mb=kb/1024; if(mb<1024) return `${mb.toFixed(1)}MB`; const gb=mb/1024; return `${gb.toFixed(1)}GB`; })()}</Text>

                    <Text color="gray">TXΔ:</Text>
                    <Text>{(() => { const b = message.metrics!.netTxBytes; if (typeof b !== 'number') return '-'; const kb=b/1024; if(kb<1024) return `${kb.toFixed(1)}KB`; const mb=kb/1024; if(mb<1024) return `${mb.toFixed(1)}MB`; const gb=mb/1024; return `${gb.toFixed(1)}GB`; })()}</Text>

                    <Text color="gray">Bytes:</Text>
                    <Text>{(() => { const b = message.metrics!.bytesReceivedDuringStream; if (typeof b !== 'number') return '-'; const kb=b/1024; if(kb<1024) return `${kb.toFixed(1)}KB`; const mb=kb/1024; if(mb<1024) return `${mb.toFixed(1)}MB`; const gb=mb/1024; return `${gb.toFixed(1)}GB`; })()}</Text>
                  </Box>
                )}
              </Flex>
            </Flex>
            
            {/* Message editor */}
            {editing && (
              <Flex direction="column" gap="2">
                <Text size="2" weight="bold">Edit Message</Text>
                <TextArea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  rows={4}
                  style={{ fontFamily: 'var(--font-family)', fontSize: '12px' }}
                />
                <Flex gap="2">
                  <Button size="1" onClick={handleSaveEdit}>
                    <Save size={12} />
                    Save
                  </Button>
                  <Button size="1" variant="soft" onClick={handleCancelEdit}>
                    <X size={12} />
                    Cancel
                  </Button>
                </Flex>
              </Flex>
            )}
            
            {(() => {
              const rawChunks = message.raw;
              if (rawChunks && Array.isArray(rawChunks) && rawChunks.length > 0) {
                return (
                  <Flex direction="column" gap="2">
                    <Text size="2" weight="bold">Raw Chunks ({rawChunks.length})</Text>
                    <Box style={{ 
                      maxHeight: '200px', 
                      overflow: 'auto',
                      background: 'var(--gray-2)',
                      padding: '8px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontFamily: 'var(--font-family)'
                    }}>
                      <pre>{JSON.stringify(rawChunks, null, 2)}</pre>
                    </Box>
                  </Flex>
                );
              }
              return null;
            })()}
            
            {message.status === 'failed' && message.errorDetails && (
              <Flex direction="column" gap="2">
                <Text size="2" weight="bold" color="red">Error Details</Text>
                <Box style={{ 
                  background: 'var(--red-2)',
                  padding: '8px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontFamily: 'var(--font-family)'
                }}>
                  <pre>{JSON.stringify(message.errorDetails, null, 2)}</pre>
                </Box>
              </Flex>
            )}
          </Flex>
        </Card>
      )}
    </Box>
  );
};
