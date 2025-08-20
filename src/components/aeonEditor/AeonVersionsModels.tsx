import { Box, Tabs, Text, Flex, IconButton, Button } from '@radix-ui/themes';
import { Trash2, Plus } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { deleteVersion, deleteSuggestedModel, restoreVersion, addVersion } from '../../store/aeonsSlice';
import SectionCard from '../devmenu/SectionCard';
import { HoldToDelete } from '../sidebarComponents/HoldToDelete';
import { HoldToLoad } from './HoldToLoad';

interface AeonVersionsModelsProps {
  aeonId: string;
}

export const AeonVersionsModels = ({ aeonId }: AeonVersionsModelsProps) => {
  const dispatch = useAppDispatch();
  const aeon = useAppSelector((s) => s.aeons.aeons[aeonId]);
  
  if (!aeon) return null;

  // Backward compatibility: ensure versions and suggestedModels exist
  const versions = aeon.versions || [];
  const suggestedModels = aeon.suggestedModels || [];

  return (
    <Box style={{ flex: 1 }}>
      <SectionCard title="Versions & Models">
        <Tabs.Root defaultValue="versions" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Tabs.List>
            <Tabs.Trigger value="versions">Versions</Tabs.Trigger>
            <Tabs.Trigger value="models">Suggested Models</Tabs.Trigger>
          </Tabs.List>
          
          <Box style={{ flex: 1, marginTop: 16, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <Tabs.Content value="versions" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              {/* Add Version Button */}
              <Flex justify="end" style={{ marginBottom: '12px' }}>
                <Button 
                  size="2" 
                  variant="soft"
                  onClick={() => {
                    const versionName = prompt('Version name:');
                    if (!versionName) return;
                    const description = prompt('Version description (optional):') || '';
                    dispatch(addVersion({ aeonId, name: versionName, description }));
                  }}
                >
                  <Plus size={14} />
                  Save Current State
                </Button>
              </Flex>

              <Box style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
                {versions.length === 0 ? (
                  <Text size="2" color="gray" style={{ textAlign: 'center', padding: '16px' }}>
                    No versions saved yet. Click "Save Current State" to create your first version.
                  </Text>
                ) : (
                  <Flex direction="column" gap="3">
                    {versions.map((version) => (
                      <Box
                        key={version.id}
                        style={{
                          padding: '16px',
                          border: '1px solid var(--gray-6)',
                          borderRadius: 'var(--radius-3)',
                          backgroundColor: 'var(--gray-1)',
                        }}
                      >
                        <Flex justify="between" align="start" gap="3">
                          <Box style={{ flex: 1 }}>
                            {/* Version Header */}
                            <Text size="3" weight="bold" style={{ display: 'block', marginBottom: '4px' }}>
                              {version.name}
                            </Text>
                            <Text size="1" color="gray" style={{ display: 'block', marginBottom: '8px' }}>
                              {new Date(version.createdAt).toLocaleDateString()} at {new Date(version.createdAt).toLocaleTimeString()}
                            </Text>
                            {version.description && (
                              <Text size="2" style={{ display: 'block', marginBottom: '12px', lineHeight: 1.4 }}>
                                {version.description}
                              </Text>
                            )}

                            {/* Snapshot Preview */}
                            {version.snapshot && (
                              <Box style={{ 
                                padding: '8px',
                                backgroundColor: 'var(--gray-2)',
                                borderRadius: 'var(--radius-2)',
                                fontSize: '11px',
                                color: 'var(--gray-11)'
                              }}>
                                <Text size="1" weight="medium" style={{ display: 'block', marginBottom: '4px' }}>
                                  Snapshot Preview:
                                </Text>
                                <Text size="1" style={{ display: 'block' }}>
                                  Model: {version.snapshot.model} | System Prompt: {version.snapshot.systemPrompt ? 'Yes' : 'None'}
                                </Text>
                                <Text size="1" style={{ display: 'block' }}>
                                  Tools: {Object.keys(version.snapshot.profile.enabledTools).length} configured
                                </Text>
                              </Box>
                            )}
                          </Box>

                          {/* Action Buttons */}
                          <Flex gap="1" align="center">
                            <HoldToLoad 
                              onLoad={() => dispatch(restoreVersion({ aeonId, versionId: version.id }))} 
                            />
                            <HoldToDelete 
                              onDelete={() => dispatch(deleteVersion({ aeonId, versionId: version.id }))} 
                            />
                          </Flex>
                        </Flex>
                      </Box>
                    ))}
                  </Flex>
                )}
              </Box>
            </Tabs.Content>

            <Tabs.Content value="models" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <Box style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
                {suggestedModels.length === 0 ? (
                  <Text size="2" color="gray" style={{ textAlign: 'center', padding: '16px' }}>
                    No suggested models yet
                  </Text>
                ) : (
                  <Flex direction="column" gap="2">
                    {suggestedModels.map((model) => (
                      <Box
                        key={model.id}
                        style={{
                          padding: '12px',
                          border: '1px solid var(--gray-6)',
                          borderRadius: 'var(--radius-2)',
                          backgroundColor: 'var(--gray-1)',
                        }}
                      >
                        <Flex justify="between" align="start" gap="2">
                          <Box style={{ flex: 1 }}>
                            <Text size="2" weight="medium" style={{ display: 'block', marginBottom: '4px' }}>
                              {model.modelName}
                            </Text>
                            <Text size="1" color="gray" style={{ display: 'block', marginBottom: '8px' }}>
                              {new Date(model.createdAt).toLocaleDateString()}
                            </Text>
                            {model.reason && (
                              <Text size="2" style={{ lineHeight: 1.4 }}>
                                {model.reason}
                              </Text>
                            )}
                          </Box>
                          <IconButton
                            size="1"
                            variant="ghost"
                            color="red"
                            onClick={() => dispatch(deleteSuggestedModel({ aeonId, modelId: model.id }))}
                          >
                            <Trash2 size={12} />
                          </IconButton>
                        </Flex>
                      </Box>
                    ))}
                  </Flex>
                )}
              </Box>
            </Tabs.Content>
          </Box>
        </Tabs.Root>
      </SectionCard>
    </Box>
  );
};
