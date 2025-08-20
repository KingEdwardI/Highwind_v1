// Main settings modal wrapper component

import { useState, useEffect } from 'react';
import { Dialog, Button, Flex, Heading, Separator } from '@radix-ui/themes';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import { updateCredentials, updateAppearance, updateChatSettings } from '../../store/settingsSlice';
import { CredentialsSection } from './CredentialsSection';
import { AppearanceSection } from './AppearanceSection';
import { ChatSection } from './ChatSection';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal = ({ isOpen, onClose }: SettingsModalProps) => {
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
    
    onClose();
  };

  const handleClose = () => {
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
    onClose();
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
    <Dialog.Root open={isOpen} onOpenChange={handleClose}>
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

        <CredentialsSection
          openaiApiKey={localSettings.openaiApiKey}
          onOpenaiApiKeyChange={(value) => setLocalSettings(prev => ({ ...prev, openaiApiKey: value }))}
          anthropicApiKey={localSettings.anthropicApiKey}
          onAnthropicApiKeyChange={(value) => setLocalSettings(prev => ({ ...prev, anthropicApiKey: value }))}
        />

        <Separator style={{ margin: '20px 0' }} />

        <AppearanceSection
          autoScroll={localSettings.autoScroll}
          showTimestamps={localSettings.showTimestamps}
          onAutoScrollChange={(value) => setLocalSettings(prev => ({ ...prev, autoScroll: value }))}
          onShowTimestampsChange={(value) => setLocalSettings(prev => ({ ...prev, showTimestamps: value }))}
        />

        <Separator style={{ margin: '20px 0' }} />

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

        <Flex gap="3" mt="5" justify="end">
          <Dialog.Close>
            <Button variant="soft" color="gray">
              Cancel
            </Button>
          </Dialog.Close>
          <Button onClick={handleSave} disabled={!hasChanges}>
            Save Changes
          </Button>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
};
