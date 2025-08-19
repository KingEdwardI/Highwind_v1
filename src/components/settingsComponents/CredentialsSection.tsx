// API credentials section component

import { Box, Text, TextField, Button, Badge, Flex } from '@radix-ui/themes';
import { Check, X, Loader2, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import axios from 'axios';

interface CredentialsSectionProps {
  openaiApiKey: string;
  onOpenaiApiKeyChange: (value: string) => void;
}

export const CredentialsSection = ({ openaiApiKey, onOpenaiApiKeyChange }: CredentialsSectionProps) => {
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [showApiKey, setShowApiKey] = useState(false);
  const [connectionError, setConnectionError] = useState<string>('');

  const testOpenAIConnection = async () => {
    if (!openaiApiKey.trim()) {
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
          'Authorization': `Bearer ${openaiApiKey}`,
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

  return (
    <Box>
      <Text size="4" weight="bold" style={{ marginBottom: '12px', display: 'block' }}>
        API Credentials
      </Text>
      
      <Box style={{ marginBottom: '16px' }}>
        <Text size="2" style={{ marginBottom: '8px', display: 'block' }}>
          OpenAI API Key
        </Text>
        <Flex gap="2" align="center" style={{ marginBottom: '8px' }}>
          <TextField.Root
            type={showApiKey ? 'text' : 'password'}
            placeholder="sk-..."
            value={openaiApiKey}
            onChange={(e) => onOpenaiApiKeyChange(e.target.value)}
            style={{ flex: 1 }}
          />
          <Button
            variant="ghost"
            size="1"
            onClick={() => setShowApiKey(!showApiKey)}
          >
            {showApiKey ? <EyeOff size={14} /> : <Eye size={14} />}
          </Button>
          <Button
            variant="outline"
            size="2"
            onClick={testOpenAIConnection}
            disabled={isTestingConnection || !openaiApiKey.trim()}
          >
            {isTestingConnection ? <Loader2 size={14} /> : 'Test'}
          </Button>
        </Flex>
        
        {connectionStatus === 'success' && (
          <Badge color="green" size="1">
            <Check size={10} /> Connected
          </Badge>
        )}
        
        {connectionStatus === 'error' && (
          <Badge color="red" size="1">
            <X size={10} /> {connectionError}
          </Badge>
        )}
      </Box>
    </Box>
  );
};
