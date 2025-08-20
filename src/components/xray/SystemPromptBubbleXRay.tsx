import { Box, Button, Card, Flex, Text, TextArea, Code, Badge } from "@radix-ui/themes";
import * as Collapsible from '@radix-ui/react-collapsible';
import { Edit2, Save, X, ChevronDown, ChevronUp } from "lucide-react";
import { useMemo, useState } from "react";
import { useAppSelector } from "../../store/hooks";
import { listToolDefs } from "../../tools/registry";
import { buildOllamaToolingSystemPrompt } from "../../tools/providerAdapters/ollama";
import { hasItems } from "../../lib/ramda-utils";
import zodToJsonSchema from 'zod-to-json-schema';
import { SystemPromptBubble } from "../messages/SystemPromptBubble";

export const SystemPromptBubbleXRay = () => {
  const { currentConversationId } = useAppSelector(state => state.chat);
  const devState = useAppSelector(state => state.dev);

  const [editing, setEditing] = useState(false);
  const [editedPrompt, setEditedPrompt] = useState('');
  const [toolsExpanded, setToolsExpanded] = useState(false);

  const toolDefs = listToolDefs();
  const useXmlPrompt = currentConversationId 
    ? (devState.profiles[currentConversationId]?.defaults.useOllamaXmlPrompt ?? true) 
    : true;

  const systemPrompt = useMemo(() => {
    return hasItems(toolDefs) && useXmlPrompt
      ? buildOllamaToolingSystemPrompt(toolDefs as any)
      : '';
  }, [toolDefs, useXmlPrompt]);

  const handleStartEdit = () => {
    setEditedPrompt(systemPrompt);
    setEditing(true);
  };

  const handleSave = () => {
    // TODO: Implement custom system prompt storage
    console.log('Save custom system prompt:', editedPrompt);
    setEditing(false);
  };

  const handleCancel = () => {
    setEditedPrompt('');
    setEditing(false);
  };

  if (!systemPrompt) return null;

  return (
    <Card style={{ background: 'var(--gray-1)', border: '1px solid var(--gray-5)' }}>
      <Flex direction="column" gap="2" style={{ padding: '8px' }}>
        <SystemPromptBubble content={systemPrompt} />

        <Flex justify="between" align="center" style={{ marginTop: '4px' }}>
          {!editing ? (
            <Button size="1" variant="soft" onClick={handleStartEdit}>
              <Edit2 size={12} />
              Edit System Prompt
            </Button>
          ) : (
            <Flex gap="1">
              <Button size="1" onClick={handleSave}>
                <Save size={12} />
                Save
              </Button>
              <Button size="1" variant="soft" onClick={handleCancel}>
                <X size={12} />
                Cancel
              </Button>
            </Flex>
          )}

          {!editing && (
            <Button 
              size="1" 
              variant="ghost"
              onClick={() => setToolsExpanded(!toolsExpanded)}
            >
              {toolsExpanded ? 'Hide' : 'Show'} Tool Details
              {toolsExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </Button>
          )}
        </Flex>

        {editing && (
          <TextArea
            value={editedPrompt}
            onChange={(e) => setEditedPrompt(e.target.value)}
            rows={12}
            style={{ 
              fontFamily: 'var(--font-family)', 
              fontSize: '12px',
              background: 'var(--gray-2)'
            }}
          />
        )}

        {!editing && toolsExpanded && (
          <Box style={{ marginTop: '6px' }}>
            <Text size="2" weight="bold" style={{ marginBottom: '6px' }}>
              Available Tools ({toolDefs.length})
            </Text>
            <Flex direction="column" gap="2">
              {toolDefs.map((tool) => (
                <Card key={tool.name} style={{ background: 'var(--gray-1)' }}>
                  <Flex direction="column" gap="1">
                    <Flex align="center" gap="2">
                      <Code size="2">{tool.name}</Code>
                      {tool.category && (
                        <Badge size="1" color="gray">{tool.category}</Badge>
                      )}
                    </Flex>
                    <Text size="1" color="gray">{tool.description}</Text>
                    {tool.argsSchema && (
                      <Box style={{ 
                        marginTop: '4px',
                        background: 'var(--gray-2)',
                        padding: '6px',
                        borderRadius: '2px'
                      }}>
                        <Text size="1" color="gray">Parameters:</Text>
                        <pre style={{ 
                          fontSize: '10px',
                          margin: '4px 0 0 0',
                          overflow: 'auto'
                        }}>
                          {JSON.stringify(
                            zodToJsonSchema(tool.argsSchema as any, tool.name),
                            null, 
                            2
                          )}
                        </pre>
                      </Box>
                    )}
                  </Flex>
                </Card>
              ))}
            </Flex>
          </Box>
        )}
      </Flex>
    </Card>
  );
};
