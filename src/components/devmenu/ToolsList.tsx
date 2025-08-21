import { useMemo, useState } from 'react';
import { Badge, Box, Flex, ScrollArea, Switch, Text, TextField, Button } from '@radix-ui/themes';
import { ChevronDown, Search } from 'lucide-react';
import SectionCard from './SectionCard';
import { toOpenAITool } from '../../tools/providerAdapters/openai';
import { toOllamaToolSpec } from '../../tools/providerAdapters/ollama';
import PermissionSelect from './PermissionSelect';
import { listToolDefs } from '../../tools/registry';
import type { Permission } from '../../store/devSlice';

type ToolsListProps = {
  isToolEnabled: (name: string) => boolean;
  getToolPermission: (name: string) => Permission;
  onToggle: (name: string, enabled: boolean) => void;
  onPermissionChange: (name: string, permission: Permission) => void;
};

const ToolsList = ({ isToolEnabled, getToolPermission, onToggle, onPermissionChange }: ToolsListProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const tools = useMemo(() => listToolDefs(), []);
  const filtered = useMemo(() => {
    if (!searchTerm) return tools;
    const term = searchTerm.toLowerCase();
    return tools.filter(tool => (
      tool.name.toLowerCase().includes(term) ||
      tool.title?.toLowerCase().includes(term) ||
      tool.description.toLowerCase().includes(term) ||
      tool.category?.toLowerCase().includes(term) ||
      tool.keywords?.some(k => k.toLowerCase().includes(term))
    ));
  }, [tools, searchTerm]);

  // track expanded state by tool name
  const [expandedByName, setExpandedByName] = useState<Record<string, boolean>>({});

  return (
    <SectionCard title="Tools">
      <Box style={{ marginBottom: 6 }}>
        <TextField.Root
          placeholder="Search tools..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          size="1"
        >
          <TextField.Slot>
            <Search size={14} />
          </TextField.Slot>
        </TextField.Root>
      </Box>
      <ScrollArea type="scroll" scrollbars="vertical" style={{ height: '100%', minHeight: 160, padding: '0 8px 0 0' }}>
        <Box style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}>
        {filtered.map((tool) => {
          const enabled = isToolEnabled(tool.name);
          const permission = getToolPermission(tool.name);
          const expanded = !!expandedByName[tool.name];
          return (
            <Box key={tool.name} style={{ border: '1px solid var(--gray-6)', borderRadius: 8, background: enabled ? 'var(--gray-1)' : 'var(--gray-3)', opacity: enabled ? 1 : 0.7 }}>
              <Box role="button" onClick={() => setExpandedByName(prev => ({ ...prev, [tool.name]: !expanded }))} style={{ cursor: 'pointer', padding: 8 }}>
                <Flex align="center" gap="2" justify="between">
                  <Flex align="center" gap="2" style={{ overflow: 'hidden', flex: 1 }}>
                    <Box onClick={(e) => { e.stopPropagation(); }}>
                      <Switch checked={enabled} onCheckedChange={(checked) => onToggle(tool.name, checked)} size="1" />
                    </Box>
                    <Text weight="medium" size="2" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {tool.title || tool.name}
                    </Text>
                    {tool.category && (<Badge variant="soft" size="1">{tool.category}</Badge>)}
                  </Flex>
                  <ChevronDown size={14} style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 120ms ease' }} />
                </Flex>
              </Box>
              {expanded && (
                <Box style={{ padding: '6px 8px 10px 8px', borderTop: '1px solid var(--gray-6)' }}>
                  {tool.description && (
                    <Text size="1" color="gray" style={{ display: 'block', marginBottom: 6 }}>
                      {tool.description}
                    </Text>
                  )}
                  <Flex align="center" gap="2" wrap="wrap" style={{ marginBottom: 6 }}>
                    {tool.argsSchema && <Badge variant="soft" size="1">Schema</Badge>}
                    {tool.conversationRole && <Badge variant="soft" size="1">{tool.conversationRole}</Badge>}
                    {tool.requiresArgs && <Badge variant="soft" size="1">requires args</Badge>}
                  </Flex>
                  <Flex align="center" gap="2" wrap="wrap" style={{ marginBottom: 6 }}>
                    {(tool.scopes || []).map((s) => (
                      <Badge key={s} variant="soft" size="1">{s}</Badge>
                    ))}
                    {tool.sideEffects === false && <Badge variant="soft" size="1">no side effects</Badge>}
                  </Flex>
                  <Flex align="center" gap="2" style={{ marginBottom: 6 }}>
                    <Button size="1" variant="soft" onClick={(e) => {
                      e.stopPropagation();
                      const spec = toOpenAITool(tool as any);
                      navigator.clipboard.writeText(JSON.stringify(spec, null, 2));
                    }}>Copy OpenAI Spec</Button>
                    <Button size="1" variant="soft" onClick={(e) => {
                      e.stopPropagation();
                      const spec = toOllamaToolSpec(tool as any);
                      navigator.clipboard.writeText(JSON.stringify(spec, null, 2));
                    }}>Copy Ollama Spec</Button>
                  </Flex>
                  <Flex align="center" gap="2">
                    <Text size="1" color="gray">Permission</Text>
                    <PermissionSelect permission={permission} onChange={(value) => onPermissionChange(tool.name, value)} />
                  </Flex>
                </Box>
              )}
            </Box>
          );
        })}
        </Box>
      </ScrollArea>
    </SectionCard>
  );
};

export default ToolsList;


