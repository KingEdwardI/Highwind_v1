import { Box, Button, Card, Flex, Text, TextField, Badge, Slider, Switch } from "@radix-ui/themes";
import { Database, X, Settings, Shield, Activity } from "lucide-react";
import { useAppSelector, useAppDispatch } from "../../store/hooks";
import { toggleStateInspector } from "../../store/uiSlice";
import { updateDefaults, type DevProfile } from "../../store/devSlice";
import { useMemo } from "react";
import { listToolDefs } from "../../tools/registry";

export const StateInspector = () => {
  const dispatch = useAppDispatch();
  const showInspector = useAppSelector(state => state.ui.xrayMode.showStateInspector);
  const currentConversationId = useAppSelector(state => state.chat.currentConversationId);
  const conversation = useAppSelector(state => 
    currentConversationId ? state.chat.conversations[currentConversationId] : null
  );
  const messages = useAppSelector(state => state.chat.messages);
  const devState = useAppSelector(state => state.dev);
  const activeAbortId = useAppSelector(state => state.chat.activeAbortId);
  
  const profile = useMemo(() => {
    if (!currentConversationId) return devState.globalDefaults;
    return devState.profiles[currentConversationId] || devState.globalDefaults;
  }, [currentConversationId, devState]);
  const mergedParams = useMemo(() => ({
    ...devState.globalDefaults.modelParams,
    ...(profile.modelParams || {}),
  }), [devState.globalDefaults.modelParams, profile.modelParams]);
  
  const allTools = listToolDefs();
  const enabledToolsCount = Object.values(profile.enabledTools).filter(Boolean).length;
  const totalTools = allTools.length;
  
  if (!showInspector || !currentConversationId) return null;
  
  const handleDefaultChange = (field: keyof DevProfile['defaults'], value: any) => {
    dispatch(updateDefaults({ 
      conversationId: currentConversationId, 
      defaults: { [field]: value } 
    }));
  };
  
  return (
    <Box
      style={{
        position: 'fixed',
        right: 0,
        top: 'var(--header-height, 56px)',
        bottom: 'var(--chat-input-height, 68px)',
        width: '320px',
        background: 'var(--gray-1)',
        borderLeft: '1px solid var(--gray-5)',
        boxShadow: '-4px 0 12px rgba(0,0,0,0.1)',
        zIndex: 'var(--z-xray, 20)',
        overflow: 'auto',
        padding: '16px',
      }}
    >
      <Flex direction="column" gap="3">
        <Flex justify="between" align="center">
          <Flex align="center" gap="2">
            <Database size={16} />
            <Text size="3" weight="bold">Live State</Text>
          </Flex>
          <Button
            size="1"
            variant="ghost"
            onClick={() => dispatch(toggleStateInspector())}
          >
            <X size={16} />
          </Button>
        </Flex>
        
        {/* Conversation Stats */}
        <Card>
          <Flex direction="column" gap="2">
            <Text size="2" weight="bold">Conversation</Text>
            <Box style={{ 
              display: 'grid', 
              gridTemplateColumns: 'auto 1fr', 
              gap: '8px',
              fontSize: '12px'
            }}>
              <Text color="gray">ID:</Text>
              <Code size="1">{currentConversationId}</Code>
              
              <Text color="gray">Messages:</Text>
              <Text>{messages.length}</Text>
              
              <Text color="gray">Tokens:</Text>
              <Text>{conversation?.totalTokens || 0}</Text>
              
              <Text color="gray">Model:</Text>
              <Badge size="1">{conversation?.selectedModel}</Badge>
              
              <Text color="gray">Created:</Text>
              <Text size="1">{new Date(conversation?.createdAt || '').toLocaleTimeString()}</Text>
            </Box>
          </Flex>
        </Card>
        
        {/* Active Settings */}
        <Card>
          <Flex direction="column" gap="3">
            <Flex align="center" gap="2">
              <Settings size={14} />
              <Text size="2" weight="bold">Active Settings</Text>
            </Flex>
            
            <Flex direction="column" gap="2">
              <Flex justify="between" align="center">
                <Text size="1">Temperature</Text>
                <Flex align="center" gap="2" style={{ flex: 1, marginLeft: '16px' }}>
                  <Slider
                    value={[mergedParams.temperature]}
                    onValueChange={([v]) => handleDefaultChange('temperature' as any, v)}
                    min={0}
                    max={2}
                    step={0.1}
                    style={{ flex: 1 }}
                  />
                  <Text size="1" style={{ minWidth: '32px' }}>
                    {mergedParams.temperature.toFixed(1)}
                  </Text>
                </Flex>
              </Flex>
              
              <Flex justify="between" align="center">
                <Text size="1">Max Tokens</Text>
                <TextField.Root
                  value={mergedParams.maxTokens}
                  onChange={(e) => handleDefaultChange('maxTokens' as any, parseInt(e.target.value) || 0)}
                  style={{ width: '80px' }}
                  size="1"
                />
              </Flex>
              
              <Flex justify="between" align="center">
                <Text size="1">Tools</Text>
                <Badge size="1" color="blue">
                  {enabledToolsCount}/{totalTools} enabled
                </Badge>
              </Flex>
              
              <Flex justify="between" align="center">
                <Text size="1">Dry Run</Text>
                <Switch
                  checked={profile.defaults.dryRun}
                  onCheckedChange={(v) => handleDefaultChange('dryRun', v)}
                />
              </Flex>
            </Flex>
          </Flex>
        </Card>
        
        {/* Permissions */}
        <Card>
          <Flex direction="column" gap="2">
            <Flex align="center" gap="2">
              <Shield size={14} />
              <Text size="2" weight="bold">Permissions</Text>
            </Flex>
            
            <Flex direction="column" gap="1" style={{ fontSize: '12px' }}>
              <Flex justify="between" align="center">
                <Text color="gray">Default:</Text>
                <Badge size="1" color={
                  profile.defaults.permission === 'allow' ? 'green' :
                  profile.defaults.permission === 'ask' ? 'orange' : 'red'
                }>
                  {profile.defaults.permission}
                </Badge>
              </Flex>
              
              {Object.entries(profile.permissions).length > 0 && (
                <>
                  <Text color="gray" style={{ marginTop: '4px' }}>Overrides:</Text>
                  {Object.entries(profile.permissions).map(([tool, perm]) => (
                    <Flex key={tool} justify="between" align="center" style={{ marginLeft: '8px' }}>
                      <Code size="1">{tool}</Code>
                      <Badge size="1" color={
                        perm === 'allow' ? 'green' :
                        perm === 'ask' ? 'orange' : 'red'
                      }>
                        {perm}
                      </Badge>
                    </Flex>
                  ))}
                </>
              )}
              
              {profile.allowlist.domains.length > 0 && (
                <>
                  <Text color="gray" style={{ marginTop: '4px' }}>Allowlist:</Text>
                  {profile.allowlist.domains.map(domain => (
                    <Code key={domain} size="1" style={{ marginLeft: '8px' }}>
                      {domain}
                    </Code>
                  ))}
                </>
              )}
            </Flex>
          </Flex>
        </Card>
        
        {/* Performance */}
        <Card>
          <Flex direction="column" gap="2">
            <Flex align="center" gap="2">
              <Activity size={14} />
              <Text size="2" weight="bold">Performance</Text>
            </Flex>
            
            <Box style={{ fontSize: '12px' }}>
              <Flex justify="between" align="center">
                <Text color="gray">Response Time:</Text>
                <Text>
                  {messages.filter(m => m.responseTime).reduce((sum, m) => 
                    sum + (m.responseTime || 0), 0
                  ) / Math.max(1, messages.filter(m => m.responseTime).length)}ms avg
                </Text>
              </Flex>
              
              <Flex justify="between" align="center">
                <Text color="gray">Tool Calls:</Text>
                <Text>{profile.recentRuns.length} total</Text>
              </Flex>
              
              <Flex justify="between" align="center">
                <Text color="gray">Failed Calls:</Text>
                <Text color="red">
                  {profile.recentRuns.filter(r => !r.ok).length}
                </Text>
              </Flex>
              
              <Flex justify="between" align="center">
                <Text color="gray">Abort Controllers:</Text>
                <Badge size="1" color={activeAbortId ? 'orange' : 'green'}>
                  {activeAbortId ? '1 active' : '0 active'}
                </Badge>
              </Flex>
            </Box>
          </Flex>
        </Card>
      </Flex>
    </Box>
  );
};

// Add missing Code component import - using Text with monospace style as substitute
const Code = ({ children, size, style }: any) => (
  <Text 
    size={size} 
    style={{ 
      fontFamily: 'var(--font-family)', 
      background: 'var(--gray-3)', 
      padding: '2px 4px',
      borderRadius: '2px',
      ...style 
    }}
  >
    {children}
  </Text>
);
