import { Box, Flex, Text, TextField, TextArea, IconButton, Tooltip } from '@radix-ui/themes';
import { Plus } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateAeon, addSuggestedModel } from '../../store/aeonsSlice';
import SectionCard from '../devmenu/SectionCard';
import { AeonModelSelector } from './AeonModelSelector';

export const AeonBasics = ({ aeonId }: { aeonId: string }) => {
  const dispatch = useAppDispatch();
  const aeon = useAppSelector((s) => s.aeons.aeons[aeonId]);
  
  if (!aeon) return null;

  const handleAddSuggestedModel = () => {
    if (!aeon.model?.trim()) return;
    
    dispatch(addSuggestedModel({
      aeonId,
      modelName: aeon.model,
      reason: 'Added as suggested model from default',
    }));
  };

  return (
    <Box width="50%">
      <SectionCard title="Basic Information">
        <Flex direction="column" gap="4" p="4">
          <Flex direction="column" gap="1">
            <Text size="2" weight="medium">Name</Text>
            <TextField.Root 
              value={aeon.name} 
              onChange={(e) => dispatch(updateAeon({ id: aeonId, changes: { name: e.target.value } }))} 
              placeholder="Enter a name for this Aeon"
            />
          </Flex>

          <Flex direction="column" gap="1">
            <Text size="2" weight="medium">Icon</Text>
            <TextField.Root
              value={aeon.icon || ''}
              onChange={(e) => dispatch(updateAeon({ id: aeonId, changes: { icon: e.target.value } }))}
              placeholder="Optional (emoji or short text, e.g. 🚀 or AGI)"
            />
          </Flex>
          
          <Flex direction="column" gap="2">
            <Text size="2" weight="medium">Description</Text>
            <TextArea 
              value={aeon.description || ''} 
              onChange={(e) => dispatch(updateAeon({ id: aeonId, changes: { description: e.target.value } }))}
              placeholder="Describe what this Aeon is designed for..."
              rows={3}
            />
          </Flex>
          
          <Flex direction="column" gap="2">
            <Text size="2" weight="medium">Default Model</Text>
            <Flex gap="2" align="end">
              <Box style={{ flex: 1 }}>
                <AeonModelSelector aeonId={aeonId} />
              </Box>
              <Tooltip content="Add current model to suggested list">
                <IconButton 
                  size="2" 
                  variant="soft"
                  onClick={handleAddSuggestedModel}
                  disabled={!aeon.model?.trim()}
                >
                  <Plus size={14} />
                </IconButton>
              </Tooltip>
            </Flex>
          </Flex>
        </Flex>
      </SectionCard>
    </Box>
  );
};
