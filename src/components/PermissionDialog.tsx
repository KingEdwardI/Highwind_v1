import { useState } from 'react';
import { 
  Button, 
  Dialog, 
  Flex, 
  Text, 
  Box,
  Checkbox,
} from '@radix-ui/themes';
import * as Label from '@radix-ui/react-label';
import { Shield, AlertTriangle } from 'lucide-react';

interface PermissionDialogProps {
  isOpen: boolean;
  toolName: string;
  toolDescription?: string;
  onDecision: (granted: boolean, rememberChoice: boolean) => void;
}

const PermissionDialog = ({ isOpen, toolName, toolDescription, onDecision }: PermissionDialogProps) => {
  const [rememberChoice, setRememberChoice] = useState(false);

  const handleAllow = () => {
    onDecision(true, rememberChoice);
  };

  const handleDeny = () => {
    onDecision(false, rememberChoice);
  };

  return (
    <Dialog.Root open={isOpen}>
      <Dialog.Content style={{ maxWidth: 450 }}>
        <Dialog.Title>
          <Flex align="center" gap="2">
            <Shield size={20} />
            Tool Permission Request
          </Flex>
        </Dialog.Title>
        
        <Flex direction="column" gap="4">
          <Box>
            <Flex align="center" gap="2" mb="2">
              <AlertTriangle size={16} color="orange" />
              <Text weight="medium">
                The tool "{toolName}" wants to execute
              </Text>
            </Flex>
            
            {toolDescription && (
              <Text size="2" color="gray" style={{ marginLeft: 24 }}>
                {toolDescription}
              </Text>
            )}
          </Box>
          
          <Box style={{ 
            padding: '12px', 
            backgroundColor: 'var(--gray-2)', 
            borderRadius: 'var(--radius-2)',
            border: '1px solid var(--gray-6)'
          }}>
            <Text size="2">
              This tool has been set to "Ask" permission mode. Do you want to allow it to run?
            </Text>
          </Box>
          
          <Flex align="center" gap="2">
            <Checkbox
              checked={rememberChoice}
              onCheckedChange={(checked) => setRememberChoice(!!checked)}
              id="remember-choice"
            />
            <Label.Root htmlFor="remember-choice" style={{ cursor: 'pointer' }}>
              <Text size="2">
                Remember my choice for this conversation
              </Text>
            </Label.Root>
          </Flex>
        </Flex>
        
        <Flex gap="3" mt="4" justify="end">
          <Button variant="soft" color="red" onClick={handleDeny}>
            Deny
          </Button>
          <Button onClick={handleAllow}>
            Allow
          </Button>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default PermissionDialog;
