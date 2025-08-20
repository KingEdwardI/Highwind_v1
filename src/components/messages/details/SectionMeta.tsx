import { Box, Text, Badge, Code } from "@radix-ui/themes";
import type { Message } from "../../../store/chatSlice";

interface SectionMetaProps {
  message: Message;
}

export const SectionMeta = ({ message }: SectionMetaProps) => {
  const estimateTokens = (text: string): number => {
    return Math.ceil(text.length / 4);
  };

  return (
    <Box style={{ 
      background: 'var(--gray-2)',
      padding: '8px',
      borderRadius: '4px',
      border: '1px dashed var(--gray-6)',
      fontSize: '12px'
    }}>
      <Text size="2" weight="bold" style={{ marginBottom: '8px', display: 'block' }}>
        Message Details
      </Text>
      
      <Box>
        <Box style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
          {/* Left: existing stats */}
          <Box style={{ 
            display: 'grid',
            gridTemplateColumns: 'auto auto',
            gap: '4px 12px',
            alignItems: 'center',
            minWidth: '260px'
          }}>
            <Text color="gray" size="1">ID:</Text>
            <Badge size="1">{message.id}</Badge>
            
            <Text color="gray" size="1">Type:</Text>
            <Text size="1">{message.kind || 'chat'}</Text>
            
            {message.model ? (
              <>
                <Text color="gray" size="1">Model:</Text>
                <Badge size="1">{message.model}</Badge>
              </>
            ) : null}
            
            <Text color="gray" size="1">Timestamp:</Text>
            <Code size="1">{new Date(message.timestamp).toLocaleTimeString()}</Code>
            
            <Text color="gray" size="1">Status:</Text>
            <Badge size="1" color={
              message.status === 'sent' ? 'green' : 
              message.status === 'failed' ? 'red' : 'orange'
            }>
              {message.status || 'sent'}
            </Badge>
            
            <Text color="gray" size="1">Tokens:</Text>
            <Text size="1">{message.tokens || `~${estimateTokens(message.text)} (est)`}</Text>
            
            {message.responseTime ? (
              <>
                <Text color="gray" size="1">Response Time:</Text>
                <Text size="1">{message.responseTime}ms</Text>
              </>
            ) : null}
          </Box>

          {/* Right: metrics */}
          {!message.isUser && message.metrics ? (
            <Box style={{ 
              display: 'grid',
              gridTemplateColumns: 'auto auto',
              gap: '4px 12px',
              alignItems: 'center',
              minWidth: '240px'
            }}>
              <Text color="gray" size="1">CPU:</Text>
              <Text size="1">{typeof message.metrics.cpuUsagePercent === 'number' ? `${message.metrics.cpuUsagePercent.toFixed(1)}%` : '-'}</Text>

              <Text color="gray" size="1">Mem Used:</Text>
              <Text size="1">{(() => { const b = message.metrics!.memUsedBytes; if (typeof b !== 'number') return '-'; const kb=b/1024; if(kb<1024) return `${kb.toFixed(1)}KB`; const mb=kb/1024; if(mb<1024) return `${mb.toFixed(1)}MB`; const gb=mb/1024; return `${gb.toFixed(1)}GB`; })()}</Text>

              <Text color="gray" size="1">Net RX Δ:</Text>
              <Text size="1">{(() => { const b = message.metrics!.netRxBytes; if (typeof b !== 'number') return '-'; const kb=b/1024; if(kb<1024) return `${kb.toFixed(1)}KB`; const mb=kb/1024; if(mb<1024) return `${mb.toFixed(1)}MB`; const gb=mb/1024; return `${gb.toFixed(1)}GB`; })()}</Text>

              <Text color="gray" size="1">Net TX Δ:</Text>
              <Text size="1">{(() => { const b = message.metrics!.netTxBytes; if (typeof b !== 'number') return '-'; const kb=b/1024; if(kb<1024) return `${kb.toFixed(1)}KB`; const mb=kb/1024; if(mb<1024) return `${mb.toFixed(1)}MB`; const gb=mb/1024; return `${gb.toFixed(1)}GB`; })()}</Text>

              <Text color="gray" size="1">Stream Bytes:</Text>
              <Text size="1">{(() => { const b = message.metrics!.bytesReceivedDuringStream; if (typeof b !== 'number') return '-'; const kb=b/1024; if(kb<1024) return `${kb.toFixed(1)}KB`; const mb=kb/1024; if(mb<1024) return `${mb.toFixed(1)}MB`; const gb=mb/1024; return `${gb.toFixed(1)}GB`; })()}</Text>
            </Box>
          ) : null}
        </Box>
      </Box>
    </Box>
  );
};
