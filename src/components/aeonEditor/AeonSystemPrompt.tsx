import { Box, TextArea } from '@radix-ui/themes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateAeon } from '../../store/aeonsSlice';
import SectionCard from '../devmenu/SectionCard';

export const AeonSystemPrompt = ({ aeonId }: { aeonId: string }) => {
  const dispatch = useAppDispatch();
  const aeon = useAppSelector((s) => s.aeons.aeons[aeonId]);
  if (!aeon) return null;
  
  return (
    <Box width="50%">
      <SectionCard title="System Instructions">
        <TextArea
          value={aeon.systemPrompt}
          onChange={(e) => dispatch(updateAeon({ id: aeonId, changes: { systemPrompt: e.target.value } }))}
          placeholder="Enter system instructions that will be sent at the beginning of every conversation with this Aeon. This defines the AI's role, behavior, and capabilities..."
          rows={12}
          style={{ minHeight: 300 }}
        />
      </SectionCard>
    </Box>
  );
};
