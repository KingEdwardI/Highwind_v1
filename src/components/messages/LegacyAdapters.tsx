// Legacy component adapters for existing message renderers
// These wrap existing components to work with the new registry system

import { MessageBubble, getVariantFromMessage } from "./MessageBubble";
import { MessageContent } from "./MessageContent";
import { ToolCallBubble } from "./ToolCallBubble";
import { SystemPromptBubble } from "./SystemPromptBubble";
import { MessageDetailCard } from "../xray/MessageDetailCard";
import { ToolXRay } from "../xray/ToolXRay";
import { StreamingCaret } from "./StreamingCaret";
import { ErrorDetailsPanel } from "./ErrorDetailsPanel";
import { RawJsonPanel } from "./RawJsonPanel";
import { getTool } from "../../tools/registry";
import { Flex, Text, Spinner } from "@radix-ui/themes";
import type { MessageRendererProps } from "./RendererRegistry";

// Legacy chat message renderer (normal/compact modes)
export const LegacyChatRenderer = ({ message }: MessageRendererProps) => {
  return (
    <MessageBubble variant={getVariantFromMessage(message)} status={message.status}>
      {(!message.isUser && message.status === 'failed') && (
        <Flex align="center" gap="2" style={{ marginBottom: 6, color: 'var(--red-11)' }}>
          <Text size="1" style={{ color: 'var(--red-11)' }}>Delivery failed</Text>
        </Flex>
      )}
      {(!message.isUser && message.status === 'sending' && (!message.text || message.text.length === 0)) ? (
        <Flex align="center" gap="2">
          <Spinner size="1" />
          <Text size="2" color="gray">Thinking…</Text>
        </Flex>
      ) : (
        <MessageContent text={message.text} isUser={message.isUser} />
      )}
      {(!message.isUser && message.status === 'sending' && message.text && message.text.length > 0) && (
        <StreamingCaret />
      )}

      {!message.isUser && message.status === 'failed' && !!message.errorDetails && (
        <ErrorDetailsPanel details={message.errorDetails} />
      )}

      {!message.isUser && Array.isArray(message.raw) && message.raw.length > 0 && (
        <RawJsonPanel value={message.raw} />
      )}
    </MessageBubble>
  );
};

// Legacy tool message renderer (normal/compact modes)
export const LegacyToolRenderer = ({ message }: MessageRendererProps) => {
  // Parse tool message format: "Tool name → {result}" or "Tool name error → message"
  const parseToolMessage = (text: string) => {
    const successMatch = text.match(/^Tool ([\w_]+) → (.+)$/);
    const errorMatch = text.match(/^Tool ([\w_]+) error → (.+)$/);
    const failedMatch = text.match(/^Tool ([\w_]+) failed: (.+)$/);
    
    if (successMatch) {
      const [, name, resultStr] = successMatch;
      try {
        const result = JSON.parse(resultStr);
        return { name, result, error: null };
      } catch {
        return { name, result: resultStr, error: null };
      }
    } else if (errorMatch || failedMatch) {
      const match = errorMatch || failedMatch;
      const [, name, errorMsg] = match!;
      return { name, result: null, error: { message: errorMsg, details: message.errorDetails } };
    }
    
    // Fallback for unknown format
    return { name: 'unknown', result: text, error: null };
  };

  const { name, result, error } = parseToolMessage(message.text);
  const tool = getTool(name);
  
  // Extract duration from raw data if available
  let duration: number | undefined;
  let args: unknown = {};
  
  if (message.raw && Array.isArray(message.raw)) {
    const aggregate = message.raw.find((r: any) => r?.aggregate);
    if (aggregate && typeof aggregate === 'object' && 'summary' in aggregate) {
      const summary = (aggregate as any).summary;
      if (summary && typeof summary.totalDurationMs === 'number') {
        duration = Math.round(summary.totalDurationMs);
      }
    }
    
    // Try to find args from tool invocation data
    const toolData = message.raw.find((r: any) => r?.name === name);
    if (toolData && typeof toolData === 'object' && 'args' in toolData) {
      args = (toolData as any).args;
    }
  }

  const status = message.status === 'sending' ? 'running' : 
                 (error ? 'failed' : 'success');

  return (
    <ToolCallBubble
      toolName={name}
      args={args}
      result={error ? undefined : result}
      status={status}
      duration={duration}
      error={error || undefined}
      category={tool?.category}
    />
  );
};

// Legacy system message renderer (normal/compact modes)
export const LegacySystemRenderer = ({ message }: MessageRendererProps) => {
  return <SystemPromptBubble content={message.text} />;
};

// Legacy X-Ray renderers (just pass through to existing components)
export const LegacyChatXRayRenderer = ({ message }: MessageRendererProps) => {
  return <MessageDetailCard message={message} />;
};

export const LegacyToolXRayRenderer = ({ message }: MessageRendererProps) => {
  return <ToolXRay message={message} />;
};

export const LegacySystemXRayRenderer = ({ message }: MessageRendererProps) => {
  return <MessageDetailCard message={message} />;
};
