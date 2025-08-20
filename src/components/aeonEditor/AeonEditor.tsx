import { Box, Tabs, Text, Flex, Button, DropdownMenu, IconButton } from '@radix-ui/themes';
import { MoreVertical, Play } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import ToolsList from '../devmenu/ToolsList';
import { updateAeon, resetAeonToDefaults, deleteAeon, startChatFromAeon } from '../../store/aeonsSlice';
import { setView } from '../../store/uiSlice';
import { AeonBasics } from './AeonBasics';
import { AeonSystemPrompt } from './AeonSystemPrompt';
import { AeonModelParams } from './AeonModelParams';
import { AeonGuards } from './AeonGuards';
import { AeonVersionsModels } from './AeonVersionsModels';

export const AeonEditor = () => {
  const dispatch = useAppDispatch();
  const { selectedAeonId, aeons } = useAppSelector((s) => s.aeons);
  const current = selectedAeonId ? aeons[selectedAeonId] : null;

  if (!current) {
    return (
      <Box style={{ padding: '12px var(--space-page-x)' }}>
        <Text size="2" color="gray">No Aeon selected.</Text>
      </Box>
    );
  }

  const profile = current.profile;

  return (
    <Box style={{ flex: 1, minHeight: 0, padding: '12px var(--space-page-x) 0 var(--space-page-x)' }}>
      <Flex align="center" justify="between" style={{ marginBottom: 16 }}>
        <Text size="4" weight="bold" style={{ letterSpacing: '-0.01em' }}>{current.name}</Text>
        <Flex gap="2" align="center">
          <Button 
            size="2" 
            variant="solid" 
            onClick={() => {
              dispatch(startChatFromAeon({ aeonId: current.id }));
              dispatch(setView('chat'));
            }}
          >
            <Play size={14} />
            Start chat
          </Button>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              <IconButton size="2" variant="soft">
                <MoreVertical size={14} />
              </IconButton>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content align="end">
              <DropdownMenu.Item onSelect={() => dispatch(resetAeonToDefaults(current.id))}>
                Reset to defaults
              </DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item onSelect={() => dispatch(deleteAeon(current.id))} style={{ color: 'var(--red-11)' }}>
                Delete Aeon
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </Flex>
      </Flex>

      {/* Unified container width for all tab content */}
      <Tabs.Root defaultValue="basics">
        <Tabs.List>
          <Tabs.Trigger value="basics">Basics</Tabs.Trigger>
          <Tabs.Trigger value="system">System Instructions</Tabs.Trigger>
          <Tabs.Trigger value="tools">Tools</Tabs.Trigger>
          <Tabs.Trigger value="config">Configuration</Tabs.Trigger>
          <Tabs.Trigger value="versions">Versions</Tabs.Trigger>
        </Tabs.List>

        <Box style={{ marginTop: 16, maxWidth: 1000, marginInline: 'auto' }}>
          <Tabs.Content value="basics">
            <AeonBasics aeonId={current.id} />
          </Tabs.Content>
          <Tabs.Content value="system">
            <AeonSystemPrompt aeonId={current.id} />
          </Tabs.Content>
          <Tabs.Content value="tools">
            <Box width="50%">
              <ToolsList
                isToolEnabled={(name) => profile.enabledTools[name] ?? true}
                getToolPermission={(name) => profile.permissions[name] || profile.defaults.permission}
                onToggle={(name, enabled) => {
                  const newProfile = {
                    ...profile,
                    enabledTools: { ...profile.enabledTools, [name]: enabled },
                  };
                  dispatch(updateAeon({ id: current.id, changes: { profile: newProfile as any } }));
                }}
                onPermissionChange={(name, permission) => {
                  const newProfile = {
                    ...profile,
                    permissions: { ...profile.permissions, [name]: permission },
                  };
                  dispatch(updateAeon({ id: current.id, changes: { profile: newProfile as any } }));
                }}
              />
            </Box>
          </Tabs.Content>
          <Tabs.Content value="config">
            <Box>
              <Flex gap="6" align="start" wrap="wrap">
                <Box style={{ flex: 1 }}>
                  <AeonModelParams aeonId={current.id} />
                </Box>
                <Box style={{ flex: 1 }}>
                  <AeonGuards aeonId={current.id} />
                </Box>
              </Flex>
            </Box>
          </Tabs.Content>
          <Tabs.Content value="versions">
            <AeonVersionsModels aeonId={current.id} />
          </Tabs.Content>
        </Box>
      </Tabs.Root>
    </Box>
  );
};
