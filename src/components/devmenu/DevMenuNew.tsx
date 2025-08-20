import { useState, useMemo } from 'react';
import { Box, Button, Dialog, Flex, Heading, Text } from '@radix-ui/themes';
import { Settings, X, Hammer, Shield, History, Search, Cpu } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setToolEnabled, setToolPermission, updateDefaults, type Permission } from '../../store/devSlice';
import ToolsList from './ToolsList';
import RunnerGuards from './RunnerGuards';
import ConversationInspector from './ConversationInspector';
import { RecentRuns } from './RecentRuns';
import ModelParams from './ModelParams';

type DevMenuNewProps = {
  isOpen: boolean;
  onClose: () => void;
};

type MenuSection = 'tools' | 'guards' | 'history' | 'inspector' | 'modelParams';

const menuItems = [
  { id: 'tools' as MenuSection, label: 'Tools', icon: Hammer },
  { id: 'guards' as MenuSection, label: 'Guards', icon: Shield },
  { id: 'history' as MenuSection, label: 'Tool History', icon: History },
  { id: 'inspector' as MenuSection, label: 'Inspector', icon: Search },
  { id: 'modelParams' as MenuSection, label: 'Model Params', icon: Cpu },
];

const DevMenuNew = ({ isOpen, onClose }: DevMenuNewProps) => {
  const [activeSection, setActiveSection] = useState<MenuSection>('tools');
  const dispatch = useAppDispatch();
  const currentConversationId = useAppSelector(state => state.chat.currentConversationId);
  const devState = useAppSelector(state => state.dev);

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

  const handleDefaultsChange = (field: 'timeoutMs' | 'maxOutputKB' | 'maxParallel' | 'dryRun' | 'exposeOpenAITools' | 'useOllamaXmlPrompt', value: number | boolean) => {
    if (!currentConversationId) return;
    dispatch(updateDefaults({ conversationId: currentConversationId, defaults: { [field]: value } }));
  };

  // Global footer actions removed; apply/reset now live in section views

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

  const renderContent = () => {
    switch (activeSection) {
      case 'tools':
        return (
          <ToolsList
            isToolEnabled={(name) => profile.enabledTools[name] ?? true}
            getToolPermission={(name) => profile.permissions[name] || profile.defaults.permission}
            onToggle={handleToolToggle}
            onPermissionChange={handlePermissionChange}
          />
        );
      case 'guards':
        return (
          <RunnerGuards
            timeoutMs={profile.defaults.timeoutMs}
            maxOutputKB={profile.defaults.maxOutputKB}
            maxParallel={profile.defaults.maxParallel}
            dryRun={profile.defaults.dryRun}
            exposeOpenAITools={profile.defaults.exposeOpenAITools}
            useOllamaXmlPrompt={profile.defaults.useOllamaXmlPrompt}
            onChange={(field, value) => handleDefaultsChange(field as any, value)}
          />
        );
      case 'history':
        return <RecentRuns runs={profile.recentRuns} />;
      case 'inspector':
        return <ConversationInspector />;
      case 'modelParams':
        return <ModelParams conversationId={currentConversationId} />;
      default:
        return null;
    }
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Content style={{ width: '768px', maxWidth: '768px', height: '80vh', maxHeight: '80vh' }}>
        <Box className="devmenu-layout">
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

          <Box className="devmenu-container">
            {/* Left Navigation Menu */}
            <Box className="devmenu-sidebar" style={{ 
              border: '1px solid var(--gray-6)', 
              borderRadius: 'var(--radius-2)', 
              backgroundColor: 'var(--gray-2)',
              padding: '4px'
            }}>
              <Flex direction="column" gap="1">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <Button
                      key={item.id}
                      variant={isActive ? "solid" : "ghost"}
                      size="2"
                      onClick={() => setActiveSection(item.id)}
                      style={{
                        justifyContent: 'flex-start',
                        width: '100%',
                        backgroundColor: isActive ? 'var(--blue-9)' : 'transparent',
                        color: isActive ? 'var(--gray-1)' : 'var(--gray-12)',
                        padding: '8px 12px',
                        margin: '2px'
                      }}
                    >
                      <Flex align="center" gap="2">
                        <Icon size={16} />
                        <Text size="2" weight={isActive ? "bold" : "medium"}>{item.label}</Text>
                      </Flex>
                    </Button>
                  );
                })}
              </Flex>
            </Box>

            {/* Right Content Area (Card with internal scroll) */}
            <Box className="devmenu-card">
              <Box className="devmenu-card-body">
                {renderContent()}
              </Box>
            </Box>
          </Box>

          {/* Footer removed per design: section-specific Reset buttons live within each view */}
        </Box>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export { DevMenuNew };
