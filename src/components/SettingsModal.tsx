import { useState } from 'react';
import { 
  Box, 
  Button, 
  Dialog, 
  Flex, 
  Heading, 
  Text, 
  TextField, 
  Switch,
  Separator,
  Badge
} from '@radix-ui/themes';
import { Check, X, Loader2, Eye, EyeOff } from 'lucide-react';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { 
  updateCredentials, 
  updateAppearance, 
  updateChatSettings,
  closeSettingsModal 
} from '../store/settingsSlice';
import axios from 'axios';

const SettingsModal = () => {
  const dispatch = useAppDispatch();
  const { isModalOpen, settings } = useAppSelector(state => state.settings);
  
  // Local form state
  const [localSettings, setLocalSettings] = useState({
    openaiApiKey: settings.credentials.openaiApiKey,
    autoScroll: settings.appearance.autoScroll,
    showTimestamps: settings.appearance.showTimestamps,
    maxTokens: settings.chat.maxTokens,
    temperature: settings.chat.temperature,
    systemMessageEnabled: settings.chat.systemMessage.enabled,
    systemMessagePrompt: settings.chat.systemMessage.defaultPrompt,
  });
  
  // Connection test state
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [showApiKey, setShowApiKey] = useState(false);
  const [connectionError, setConnectionError] = useState<string>('');

  const handleSave = () => {
    // Update all settings at once
    dispatch(updateCredentials({ openaiApiKey: localSettings.openaiApiKey }));
    dispatch(updateAppearance({ 
      autoScroll: localSettings.autoScroll,
      showTimestamps: localSettings.showTimestamps 
    }));
    dispatch(updateChatSettings({ 
      maxTokens: localSettings.maxTokens,
      temperature: localSettings.temperature,
      systemMessage: {
        enabled: localSettings.systemMessageEnabled,
        defaultPrompt: localSettings.systemMessagePrompt,
      },
    }));
    
    dispatch(closeSettingsModal());
  };

  const handleClose = () => {
    // Reset local state to saved values
    setLocalSettings({
      openaiApiKey: settings.credentials.openaiApiKey,
      autoScroll: settings.appearance.autoScroll,
      showTimestamps: settings.appearance.showTimestamps,
      maxTokens: settings.chat.maxTokens,
      temperature: settings.chat.temperature,
      systemMessageEnabled: settings.chat.systemMessage.enabled,
      systemMessagePrompt: settings.chat.systemMessage.defaultPrompt,
    });
    setConnectionStatus('idle');
    setConnectionError('');
    dispatch(closeSettingsModal());
  };

  const testOpenAIConnection = async () => {
    if (!localSettings.openaiApiKey.trim()) {
      setConnectionError('API key is required');
      setConnectionStatus('error');
      return;
    }

    setIsTestingConnection(true);
    setConnectionStatus('idle');
    setConnectionError('');

    try {
      const response = await axios.get('https://api.openai.com/v1/models', {
        headers: {
          'Authorization': `Bearer ${localSettings.openaiApiKey}`,
        },
        timeout: 10000,
      });

      if (response.status === 200) {
        setConnectionStatus('success');
      } else {
        throw new Error('Unexpected response');
      }
    } catch (error) {
      setConnectionStatus('error');
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          setConnectionError('Invalid API key');
        } else if (error.response?.status === 429) {
          setConnectionError('Rate limit exceeded');
        } else if (error.code === 'ECONNABORTED') {
          setConnectionError('Connection timeout');
        } else {
          setConnectionError('Connection failed');
        }
      } else {
        setConnectionError('Unknown error occurred');
      }
    } finally {
      setIsTestingConnection(false);
    }
  };

  const hasChanges = 
    localSettings.openaiApiKey !== settings.credentials.openaiApiKey ||
    localSettings.autoScroll !== settings.appearance.autoScroll ||
    localSettings.showTimestamps !== settings.appearance.showTimestamps ||
    localSettings.maxTokens !== settings.chat.maxTokens ||
    localSettings.temperature !== settings.chat.temperature ||
    localSettings.systemMessageEnabled !== settings.chat.systemMessage.enabled ||
    localSettings.systemMessagePrompt !== settings.chat.systemMessage.defaultPrompt;

  return (
    <Dialog.Root open={isModalOpen} onOpenChange={handleClose}>
      <Dialog.Content
        style={{
          maxWidth: '480px',
          padding: '24px',
          backgroundColor: 'var(--gray-2)',
          border: '1px solid var(--gray-6)',
        }}
      >
        <Dialog.Title>
          <Heading size="5" style={{ marginBottom: '16px' }}>Settings</Heading>
        </Dialog.Title>

        <Flex direction="column" gap="4">
          {/* API Credentials Section */}
          <Box>
            <Heading size="3" style={{ marginBottom: '12px', color: 'var(--gray-11)' }}>
              API Credentials
            </Heading>
            
            <Box style={{ marginBottom: '16px' }}>
              <Text size="2" weight="medium" style={{ display: 'block', marginBottom: '8px' }}>
                OpenAI API Key
              </Text>
              <Flex gap="2" align="center">
                <Flex align="center" style={{ flex: 1, position: 'relative' }}>
                  <TextField.Root
                    type={showApiKey ? 'text' : 'password'}
                    placeholder="sk-..."
                    value={localSettings.openaiApiKey}
                    onChange={(e) => setLocalSettings(prev => ({ 
                      ...prev, 
                      openaiApiKey: (e.target as HTMLInputElement).value 
                    }))}
                    style={{ 
                      flex: 1,
                      paddingRight: '34px'
                    }}
                  />
                  <Flex
                    align="center"
                    justify="center"
                    style={{
                      position: 'absolute',
                      right: '2px',
                      top: '0',
                      bottom: '0',
                      width: '32px'
                    }}
                  >
                    <Button
                      variant="ghost"
                      size="1"
                      onClick={() => setShowApiKey(!showApiKey)}
                      style={{ 
                        padding: '4px',
                        width: '20px',
                        height: '20px'
                      }}
                    >
                      {showApiKey ? <EyeOff size={14} /> : <Eye size={14} />}
                    </Button>
                  </Flex>
                </Flex>
                <Button
                  variant="outline"
                  size="2"
                  onClick={testOpenAIConnection}
                  disabled={isTestingConnection || !localSettings.openaiApiKey.trim()}
                >
                  {isTestingConnection ? (
                    <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                  ) : (
                    'Test'
                  )}
                </Button>
              </Flex>
              
              {/* Connection Status */}
              {connectionStatus !== 'idle' && (
                <Flex align="center" gap="2" style={{ marginTop: '8px' }}>
                  {connectionStatus === 'success' && (
                    <>
                      <Check size={14} color="var(--green-10)" />
                      <Badge color="green" size="1">Connected</Badge>
                    </>
                  )}
                  {connectionStatus === 'error' && (
                    <>
                      <X size={14} color="var(--red-10)" />
                      <Badge color="red" size="1">{connectionError}</Badge>
                    </>
                  )}
                </Flex>
              )}
            </Box>
          </Box>

          <Separator style={{ margin: '8px 0' }} />

          {/* Appearance Section */}
          <Box>
            <Heading size="3" style={{ marginBottom: '12px', color: 'var(--gray-11)' }}>
              Appearance
            </Heading>
            
            <Flex direction="column" gap="3">
              <Flex justify="between" align="center">
                <Box>
                  <Text size="2" weight="medium">Auto-scroll</Text>
                  <Text size="1" color="gray" style={{ display: 'block' }}>
                    Automatically scroll to new messages
                  </Text>
                </Box>
                <Switch
                  checked={localSettings.autoScroll}
                  onCheckedChange={(checked) => setLocalSettings(prev => ({ 
                    ...prev, 
                    autoScroll: checked 
                  }))}
                />
              </Flex>
              
              <Flex justify="between" align="center">
                <Box>
                  <Text size="2" weight="medium">Show timestamps</Text>
                  <Text size="1" color="gray" style={{ display: 'block' }}>
                    Display message timestamps
                  </Text>
                </Box>
                <Switch
                  checked={localSettings.showTimestamps}
                  onCheckedChange={(checked) => setLocalSettings(prev => ({ 
                    ...prev, 
                    showTimestamps: checked 
                  }))}
                />
              </Flex>
            </Flex>
          </Box>

          <Separator style={{ margin: '8px 0' }} />

          {/* Chat Behavior Section */}
          <Box>
            <Heading size="3" style={{ marginBottom: '12px', color: 'var(--gray-11)' }}>
              Chat Behavior
            </Heading>
            
            <Flex direction="column" gap="3">
              <Box>
                <Text size="2" weight="medium" style={{ display: 'block', marginBottom: '8px' }}>
                  Max Tokens
                </Text>
                <TextField.Root
                  type="number"
                  min="1"
                  max="8192"
                  value={localSettings.maxTokens.toString()}
                  onChange={(e) => setLocalSettings(prev => ({ 
                    ...prev, 
                    maxTokens: parseInt(e.target.value) || 2048 
                  }))}
                />
              </Box>
              
              <Box>
                <Text size="2" weight="medium" style={{ display: 'block', marginBottom: '8px' }}>
                  Temperature ({localSettings.temperature.toFixed(1)})
                </Text>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={localSettings.temperature}
                  onChange={(e) => setLocalSettings(prev => ({ 
                    ...prev, 
                    temperature: parseFloat(e.target.value) 
                  }))}
                  style={{
                    width: '100%',
                    height: '20px',
                    backgroundColor: 'var(--gray-4)',
                    borderRadius: '10px',
                    outline: 'none',
                  }}
                />
                <Flex justify="between" style={{ marginTop: '4px' }}>
                  <Text size="1" color="gray">Focused</Text>
                  <Text size="1" color="gray">Creative</Text>
                </Flex>
              </Box>
            </Flex>
          </Box>

          <Separator style={{ margin: '16px 0' }} />

          {/* System Messages */}
          <Box>
            <Heading size="3" style={{ marginBottom: '16px' }}>System Messages</Heading>
            <Flex direction="column" gap="3">
              <Flex justify="between" align="center">
                <Box>
                  <Text size="2" weight="medium">Auto-insert system message</Text>
                  <Text size="1" color="gray" style={{ display: 'block', marginTop: '2px' }}>
                    Automatically add system message to new conversations
                  </Text>
                </Box>
                <Switch
                  checked={localSettings.systemMessageEnabled}
                  onCheckedChange={(checked) => setLocalSettings(prev => ({ 
                    ...prev, 
                    systemMessageEnabled: checked 
                  }))}
                />
              </Flex>
              
              <Box>
                <Text size="2" weight="medium" style={{ display: 'block', marginBottom: '8px' }}>
                  Default system prompt
                </Text>
                <TextField.Root
                  placeholder="You are a helpful AI assistant."
                  value={localSettings.systemMessagePrompt}
                  onChange={(e) => setLocalSettings(prev => ({ 
                    ...prev, 
                    systemMessagePrompt: (e.target as HTMLInputElement).value 
                  }))}
                  style={{ width: '100%' }}
                />
                <Text size="1" color="gray" style={{ display: 'block', marginTop: '4px' }}>
                  Use :system &lt;message&gt; to insert system messages manually
                </Text>
              </Box>
            </Flex>
          </Box>
        </Flex>

        {/* Actions */}
        <Flex gap="2" justify="end" style={{ marginTop: '24px' }}>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave}
            disabled={!hasChanges}
          >
            Save Changes
          </Button>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export { SettingsModal };
