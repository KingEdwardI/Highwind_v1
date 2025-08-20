import { useState } from 'react';
import { Box, TextArea, Flex, Text, TextField, IconButton, Tooltip } from '@radix-ui/themes';
import { Save } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateAeon, addVersion, deleteVersion } from '../../store/aeonsSlice';
import SectionCard from '../devmenu/SectionCard';
import { HoldToLoad } from './HoldToLoad';
import { HoldToDelete } from '../sidebarComponents/HoldToDelete';

export const AeonSystemPrompt = ({ aeonId }: { aeonId: string }) => {
  const dispatch = useAppDispatch();
  const aeon = useAppSelector((s) => s.aeons.aeons[aeonId]);
  const [versionTitle, setVersionTitle] = useState('');
  
  if (!aeon) return null;

  const handleSaveVersion = () => {
    if (!aeon.systemPrompt?.trim()) return;
    
    const title = versionTitle.trim() || `Instructions ${new Date().toLocaleDateString()}`;
    dispatch(addVersion({
      aeonId,
      name: title,
      description: aeon.systemPrompt,
    }));
    setVersionTitle('');
  };
  
  // Backward compatibility: ensure versions exist
  const versions = aeon.versions || [];
  // Filter for system instruction versions (they contain system prompts, not descriptions)
  const systemVersions = versions.filter(v => 
    v.description && v.description.length > 50 && 
    (v.description.includes('You are') || v.description.includes('system') || v.name.toLowerCase().includes('instruction'))
  );

  return (
    <Flex gap="6" align="start" style={{ flexWrap: 'nowrap' }}>
      <Box style={{ flex: 1 }}>
        <SectionCard title="System Instructions">
          <Flex direction="column" gap="3" p="4">
            <TextArea
              value={aeon.systemPrompt}
              onChange={(e) => dispatch(updateAeon({ id: aeonId, changes: { systemPrompt: e.target.value } }))}
              placeholder="Enter system instructions that will be sent at the beginning of every conversation with this Aeon. This defines the AI's role, behavior, and capabilities..."
              rows={12}
              style={{ minHeight: 300 }}
            />
            <Flex gap="2" align="end">
              <Box style={{ flex: 1 }}>
                <Text size="1" color="gray" style={{ display: 'block', marginBottom: '4px' }}>
                  Save as Version (optional title)
                </Text>
                <TextField.Root 
                  value={versionTitle}
                  onChange={(e) => setVersionTitle(e.target.value)}
                  placeholder={`Instructions ${new Date().toLocaleDateString()}`}
                />
              </Box>
              <Tooltip content="Save current instructions as a version">
                <IconButton 
                  size="2" 
                  variant="soft"
                  onClick={handleSaveVersion}
                  disabled={!aeon.systemPrompt?.trim()}
                >
                  <Save size={14} />
                </IconButton>
              </Tooltip>
            </Flex>
          </Flex>
        </SectionCard>
      </Box>

      <Box style={{ flex: 1 }}>
        <SectionCard title="Saved Versions">
          <Box p="4" style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {systemVersions.length === 0 ? (
              <Text size="2" color="gray" style={{ textAlign: 'center', padding: '16px' }}>
                No instruction versions saved yet
              </Text>
            ) : (
              <Flex direction="column" gap="2">
                {systemVersions.map((version) => (
                  <Box
                    key={version.id}
                    style={{
                      padding: '12px',
                      border: '1px solid var(--gray-6)',
                      borderRadius: 'var(--radius-2)',
                      backgroundColor: 'var(--gray-1)',
                    }}
                  >
                    <Flex justify="between" align="start" gap="2">
                      <Box style={{ flex: 1 }}>
                        <Flex align="center" gap="2" style={{ marginBottom: '4px' }}>
                          <Text size="2" weight="medium" style={{ flex: 1 }}>
                            {version.name}
                          </Text>
                          <HoldToLoad
                            onLoad={() => dispatch(updateAeon({ 
                              id: aeonId, 
                              changes: { systemPrompt: version.description } 
                            }))}
                          />
                        </Flex>
                        <Text size="1" color="gray" style={{ display: 'block', marginBottom: '8px' }}>
                          {new Date(version.createdAt).toLocaleDateString()}
                        </Text>
                        <Text 
                          size="2" 
                          style={{ 
                            lineHeight: 1.4, 
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {version.description}
                        </Text>
                      </Box>
                      <HoldToDelete
                        onDelete={() => dispatch(deleteVersion({ aeonId, versionId: version.id }))}
                      />
                    </Flex>
                  </Box>
                ))}
              </Flex>
            )}
          </Box>
        </SectionCard>
      </Box>
    </Flex>
  );
};
