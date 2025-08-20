import { Box, Tabs, Text, Flex, Button, IconButton, DropdownMenu } from '@radix-ui/themes';
import { MoreVertical, Save, RotateCcw } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateCredentials, updateAppearance, updateChatSettings, resetSettings } from '../../store/settingsSlice';
import { setView } from '../../store/uiSlice';
import { CredentialsSection } from './CredentialsSection';
import { AppearanceSection } from './AppearanceSection';
import { ChatSection } from './ChatSection';

export const SettingsPage = () => {
  const dispatch = useAppDispatch();
  const { settings } = useAppSelector(state => state.settings);
  
  // Local form state
  const [localSettings, setLocalSettings] = useState({
    openaiApiKey: settings.credentials.openaiApiKey,
    anthropicApiKey: settings.credentials.anthropicApiKey,
    autoScroll: settings.appearance.autoScroll,
    showTimestamps: settings.appearance.showTimestamps,
    maxTokens: settings.chat.maxTokens,
    temperature: settings.chat.temperature,
    systemMessageEnabled: settings.chat.systemMessage.enabled,
    systemMessagePrompt: settings.chat.systemMessage.defaultPrompt,
    storeRawChunks: false,
  });

  // Sync local state when settings change (e.g., loaded from localStorage)
  useEffect(() => {
    setLocalSettings({
      openaiApiKey: settings.credentials.openaiApiKey,
      anthropicApiKey: settings.credentials.anthropicApiKey,
      autoScroll: settings.appearance.autoScroll,
      showTimestamps: settings.appearance.showTimestamps,
      maxTokens: settings.chat.maxTokens,
      temperature: settings.chat.temperature,
      systemMessageEnabled: settings.chat.systemMessage.enabled,
      systemMessagePrompt: settings.chat.systemMessage.defaultPrompt,
      storeRawChunks: false,
    });
  }, [settings]);

  const handleSave = () => {
    // Update all settings at once
    dispatch(updateCredentials({ 
      openaiApiKey: localSettings.openaiApiKey,
      anthropicApiKey: localSettings.anthropicApiKey 
    }));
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
  };

  const handleReset = () => {
    // Reset local state to saved values
    setLocalSettings({
      openaiApiKey: settings.credentials.openaiApiKey,
      anthropicApiKey: settings.credentials.anthropicApiKey,
      autoScroll: settings.appearance.autoScroll,
      showTimestamps: settings.appearance.showTimestamps,
      maxTokens: settings.chat.maxTokens,
      temperature: settings.chat.temperature,
      systemMessageEnabled: settings.chat.systemMessage.enabled,
      systemMessagePrompt: settings.chat.systemMessage.defaultPrompt,
      storeRawChunks: false,
    });
  };

  const handleResetToDefaults = () => {
    dispatch(resetSettings());
    // Update local state to match defaults
    setLocalSettings({
      openaiApiKey: '',
      anthropicApiKey: '',
      autoScroll: true,
      showTimestamps: false,
      maxTokens: 1000,
      temperature: 0.7,
      systemMessageEnabled: false,
      systemMessagePrompt: '',
      storeRawChunks: false,
    });
  };

  const hasChanges = 
    localSettings.openaiApiKey !== settings.credentials.openaiApiKey ||
    localSettings.anthropicApiKey !== settings.credentials.anthropicApiKey ||
    localSettings.autoScroll !== settings.appearance.autoScroll ||
    localSettings.showTimestamps !== settings.appearance.showTimestamps ||
    localSettings.maxTokens !== settings.chat.maxTokens ||
    localSettings.temperature !== settings.chat.temperature ||
    localSettings.systemMessageEnabled !== settings.chat.systemMessage.enabled ||
    localSettings.systemMessagePrompt !== settings.chat.systemMessage.defaultPrompt;

  return (
    <Box style={{ flex: 1, minHeight: 0, padding: '12px var(--space-page-x) 0 var(--space-page-x)' }}>
      <Flex align="center" justify="between" style={{ marginBottom: 16 }}>
        <Text size="4" weight="bold" style={{ letterSpacing: '-0.01em' }}>Settings</Text>
        <Flex gap="2" align="center">
          <Button 
            size="2" 
            variant="soft" 
            onClick={handleReset}
            disabled={!hasChanges}
          >
            <RotateCcw size={14} />
            Reset Changes
          </Button>
          <Button 
            size="2" 
            variant="solid" 
            onClick={handleSave}
            disabled={!hasChanges}
          >
            <Save size={14} />
            Save Settings
          </Button>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              <IconButton size="2" variant="soft">
                <MoreVertical size={14} />
              </IconButton>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content align="end">
              <DropdownMenu.Item onSelect={handleResetToDefaults}>
                Reset to defaults
              </DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item onSelect={() => dispatch(setView('chat'))}>
                Back to chat
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </Flex>
      </Flex>

      {/* Unified container width for all tab content */}
      <Tabs.Root defaultValue="credentials">
        <Tabs.List>
          <Tabs.Trigger value="credentials">Credentials</Tabs.Trigger>
          <Tabs.Trigger value="appearance">Appearance</Tabs.Trigger>
          <Tabs.Trigger value="chat">Chat Settings</Tabs.Trigger>
        </Tabs.List>

        <Box style={{ marginTop: 16, maxWidth: 1000, marginInline: 'auto' }}>
          <Tabs.Content value="credentials">
            <CredentialsSection
              openaiApiKey={localSettings.openaiApiKey}
              onOpenaiApiKeyChange={(value) => setLocalSettings(prev => ({ ...prev, openaiApiKey: value }))}
              anthropicApiKey={localSettings.anthropicApiKey}
              onAnthropicApiKeyChange={(value) => setLocalSettings(prev => ({ ...prev, anthropicApiKey: value }))}
            />
          </Tabs.Content>
          <Tabs.Content value="appearance">
            <AppearanceSection
              autoScroll={localSettings.autoScroll}
              showTimestamps={localSettings.showTimestamps}
              onAutoScrollChange={(value) => setLocalSettings(prev => ({ ...prev, autoScroll: value }))}
              onShowTimestampsChange={(value) => setLocalSettings(prev => ({ ...prev, showTimestamps: value }))}
            />
          </Tabs.Content>
          <Tabs.Content value="chat">
            <ChatSection
              maxTokens={localSettings.maxTokens}
              temperature={localSettings.temperature}
              systemMessageEnabled={localSettings.systemMessageEnabled}
              systemMessagePrompt={localSettings.systemMessagePrompt}
              storeRawChunks={localSettings.storeRawChunks}
              onMaxTokensChange={(value) => setLocalSettings(prev => ({ ...prev, maxTokens: value }))}
              onTemperatureChange={(value) => setLocalSettings(prev => ({ ...prev, temperature: value }))}
              onSystemMessageEnabledChange={(value) => setLocalSettings(prev => ({ ...prev, systemMessageEnabled: value }))}
              onSystemMessagePromptChange={(value) => setLocalSettings(prev => ({ ...prev, systemMessagePrompt: value }))}
              onStoreRawChunksChange={(value) => setLocalSettings(prev => ({ ...prev, storeRawChunks: value }))}
            />
          </Tabs.Content>
        </Box>
      </Tabs.Root>
    </Box>
  );
};
