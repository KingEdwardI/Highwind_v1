import { useState, useMemo } from 'react';
import { Box, Button, Dialog, Flex, Heading, Separator, Text } from '@radix-ui/themes';
import { Settings, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { applyAsDefault, resetProfile, setToolEnabled, setToolPermission, updateAllowlist, updateDefaults, type Permission } from '../../store/devSlice';
import ToolsList from './ToolsList';
import RunnerGuards from './RunnerGuards';
import NetworkAllowlist from './NetworkAllowlist';
import RecentRuns from './RecentRuns';
import ConversationInspector from './ConversationInspector';

type DevModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

const DevModal = ({ isOpen, onClose }: DevModalProps) => {
  const dispatch = useAppDispatch();
  const currentConversationId = useAppSelector(state => state.chat.currentConversationId);
  const devState = useAppSelector(state => state.dev);

  const [newDomain, setNewDomain] = useState('');

  const profile = useMemo(() => {
    if (!currentConversationId) return devState.globalDefaults;
    return devState.profiles[currentConversationId] || devState.globalDefaults;
  }, [currentConversationId, devState.profiles, devState.globalDefaults]);

  const handleToolToggle = (toolName: string, enabled: boolean) => {
    if (!currentConversationId) return;
    dispatch(setToolEnabled({ conversationId: currentConversationId, toolName, enabled }));
  };

  const handlePermissionChange = (toolName: string, permission: Permission) => {
    if (!currentConversationId) return;
    dispatch(setToolPermission({ conversationId: currentConversationId, toolName, permission }));
  };

  const handleDefaultsChange = (field: 'timeoutMs' | 'maxOutputKB' | 'maxParallel' | 'dryRun', value: number | boolean) => {
    if (!currentConversationId) return;
    dispatch(updateDefaults({ conversationId: currentConversationId, defaults: { [field]: value } }));
  };

  const handleAddDomain = () => {
    if (!currentConversationId || !newDomain.trim()) return;
    const currentDomains = profile.allowlist.domains;
    if (!currentDomains.includes(newDomain.trim())) {
      dispatch(updateAllowlist({ conversationId: currentConversationId, domains: [...currentDomains, newDomain.trim()] }));
      setNewDomain('');
    }
  };

  const handleRemoveDomain = (domain: string) => {
    if (!currentConversationId) return;
    dispatch(updateAllowlist({ conversationId: currentConversationId, domains: profile.allowlist.domains.filter(d => d !== domain) }));
  };

  const handleApplyAsDefault = () => dispatch(applyAsDefault(profile));
  const handleResetToDefaults = () => { if (currentConversationId) dispatch(resetProfile(currentConversationId)); };

  if (!currentConversationId) {
    return (
      <Dialog.Root open={isOpen}>
        <Dialog.Content style={{ maxWidth: 400 }}>
          <Dialog.Title>
            <Heading size="4">Dev Menu</Heading>
          </Dialog.Title>
          <Text>No active conversation. Start a conversation to use dev tools.</Text>
          <Flex gap="3" mt="4" justify="end">
            <Dialog.Close>
              <Button variant="soft" onClick={onClose}>Close</Button>
            </Dialog.Close>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>
    );
  }

  return (
    <Dialog.Root open={isOpen}>
      <Dialog.Content style={{ maxWidth: 720, maxHeight: '80vh' }}>
        <Flex align="center" justify="between" mb="3">
          <Dialog.Title>
            <Flex align="center" gap="2">
              <Settings size={18} />
              <Heading size="4">Dev Menu</Heading>
            </Flex>
          </Dialog.Title>
          <Dialog.Close>
            <Button variant="ghost" size="1" onClick={onClose}>
              <X size={16} />
            </Button>
          </Dialog.Close>
        </Flex>

        <Box style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: 16, height: 'calc(80vh - 108px)', alignItems: 'start' }}>
          {/* Left: Tools */}
          <Box style={{ display: 'grid', gridTemplateRows: '1fr', minHeight: 0 }}>
            <ToolsList
              isToolEnabled={(name) => profile.enabledTools[name] ?? true}
              getToolPermission={(name) => profile.permissions[name] || profile.defaults.permission}
              onToggle={handleToolToggle}
              onPermissionChange={handlePermissionChange}
            />
          </Box>

          {/* Right: Settings */}
          <Box style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
            <RunnerGuards
              timeoutMs={profile.defaults.timeoutMs}
              maxOutputKB={profile.defaults.maxOutputKB}
              maxParallel={profile.defaults.maxParallel}
              dryRun={profile.defaults.dryRun}
              onChange={handleDefaultsChange}
            />

            <NetworkAllowlist
              domains={profile.allowlist.domains}
              newDomain={newDomain}
              setNewDomain={setNewDomain}
              onAdd={handleAddDomain}
              onRemove={handleRemoveDomain}
            />

            <RecentRuns runs={profile.recentRuns} />
            <ConversationInspector />
          </Box>
        </Box>

        <Separator mt="3" mb="3" />
        <Flex gap="2" justify="end">
          <Flex gap="2">
            <Button variant="soft" size="1" onClick={handleResetToDefaults}>Reset to Defaults</Button>
            <Button variant="soft" size="1" onClick={handleApplyAsDefault}>Apply to All Conversations</Button>
          </Flex>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default DevModal;


