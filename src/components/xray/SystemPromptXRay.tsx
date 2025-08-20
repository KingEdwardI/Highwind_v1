import { Box, Button, Card, Flex, Text, TextArea, Code, Badge } from "@radix-ui/themes";
import * as Collapsible from '@radix-ui/react-collapsible';
import { Settings, ChevronRight, ChevronDown, ChevronUp, Edit2, Save, X } from "lucide-react";
import { useState } from "react";
import { useAppSelector } from "../../store/hooks";
import { listToolDefs } from "../../tools/registry";
import { buildOllamaToolingSystemPrompt } from "../../tools/providerAdapters/ollama";
import { hasItems } from "../../lib/ramda-utils";
import zodToJsonSchema from 'zod-to-json-schema';

export const SystemPromptXRay = () => {
  const { currentConversationId } = useAppSelector(state => state.chat);
  const devState = useAppSelector(state => state.dev);
  const [expanded, setExpanded] = useState(false);
  const [toolsExpanded, setToolsExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editedPrompt, setEditedPrompt] = useState('');
  
  const toolDefs = listToolDefs();
  const useXmlPrompt = currentConversationId 
    ? (devState.profiles[currentConversationId]?.defaults.useOllamaXmlPrompt ?? true) 
    : true;
  
  const systemPrompt = hasItems(toolDefs) && useXmlPrompt
    ? buildOllamaToolingSystemPrompt(toolDefs as any)
    : '';
  
  if (!systemPrompt) return null;
  
  const handleEdit = () => {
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
  
  return (
    <Card 
      style={{ 
        margin: '12px var(--space-page-x)',
        background: 'var(--gray-2)',
        border: '1px solid var(--gray-5)',
      }}
    >
      <Flex direction="column" gap="2">
        <Flex 
          align="center" 
          justify="between"
          style={{ cursor: 'pointer' }}
          onClick={() => setExpanded(!expanded)}
        >
          <Flex align="center" gap="2">
            {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            <Settings size={16} />
            <Text size="2" weight="bold">System Message (Tool Injection)</Text>
            <Badge size="1" color="blue">{toolDefs.length} tools</Badge>
          </Flex>
          {!expanded && (
            <Button size="1" variant="ghost" onClick={(e) => { e.stopPropagation(); handleEdit(); }}>
              <Edit2 size={12} />
            </Button>
          )}
        </Flex>
        
        <Collapsible.Root open={expanded}>
          <Collapsible.Content>
            <Flex direction="column" gap="3" style={{ paddingTop: '8px' }}>
              {!editing ? (
                <>
                  <Box style={{ 
                    background: 'var(--gray-1)',
                    padding: '12px',
                    borderRadius: '4px',
                    maxHeight: '400px',
                    overflow: 'auto',
                  }}>
                    <pre style={{ 
                      fontSize: '11px', 
                      fontFamily: 'var(--font-family)',
                      whiteSpace: 'pre-wrap',
                      margin: 0
                    }}>
                      {systemPrompt}
                    </pre>
                  </Box>
                  
                  <Flex justify="between" align="center">
                    <Button size="1" variant="soft" onClick={handleEdit}>
                      <Edit2 size={12} />
                      Edit System Prompt
                    </Button>
                    
                    <Button 
                      size="1" 
                      variant="ghost"
                      onClick={() => setToolsExpanded(!toolsExpanded)}
                    >
                      {toolsExpanded ? 'Hide' : 'Show'} Tool Details
                      {toolsExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </Button>
                  </Flex>
                  
                  {toolsExpanded && (
                    <Box style={{ marginTop: '8px' }}>
                      <Text size="2" weight="bold" style={{ marginBottom: '8px' }}>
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
                </>
              ) : (
                <Flex direction="column" gap="2">
                  <Text size="2" weight="bold">Edit System Prompt</Text>
                  <TextArea
                    value={editedPrompt}
                    onChange={(e) => setEditedPrompt(e.target.value)}
                    rows={15}
                    style={{ 
                      fontFamily: 'var(--font-family)', 
                      fontSize: '11px',
                      background: 'var(--gray-1)'
                    }}
                  />
                  <Flex gap="2">
                    <Button size="1" onClick={handleSave}>
                      <Save size={12} />
                      Save
                    </Button>
                    <Button size="1" variant="soft" onClick={handleCancel}>
                      <X size={12} />
                      Cancel
                    </Button>
                  </Flex>
                  <Text size="1" color="orange">
                    Note: Custom system prompts are not yet implemented. This will be saved for the current session only.
                  </Text>
                </Flex>
              )}
            </Flex>
          </Collapsible.Content>
        </Collapsible.Root>
      </Flex>
    </Card>
  );
};
