import { Box, Button, Flex, TextArea } from "@radix-ui/themes";
import { Edit2, Save, X, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import { updateSystemPrompt } from "../../../store/devSlice";
import { getCurrentSystemPrompt, isSystemPromptCustom } from "../../../lib/systemPrompt";
import { listToolDefs } from "../../../tools/registry";
import { buildOllamaToolingSystemPrompt } from "../../../tools/providerAdapters/ollama";
import { hasItems } from "../../../lib/ramda-utils";
import type { Message } from "../../../store/chatSlice";

interface SectionEditSystemPromptProps {
  message: Message;
}

export const SectionEditSystemPrompt = ({ message: _message }: SectionEditSystemPromptProps) => {
  const dispatch = useAppDispatch();
  const currentConversationId = useAppSelector(state => state.chat.currentConversationId);
  const state = useAppSelector(state => state);
  
  const currentSystemPrompt = getCurrentSystemPrompt(state, currentConversationId);
  const isCustom = isSystemPromptCustom(state, currentConversationId);
  
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(currentSystemPrompt);
  
  const handleSaveEdit = () => {
    if (currentConversationId) {
      dispatch(updateSystemPrompt({ 
        conversationId: currentConversationId, 
        systemPrompt: editText || undefined
      }));
    }
    setEditing(false);
  };
  
  const handleCancelEdit = () => {
    setEditText(currentSystemPrompt);
    setEditing(false);
  };

  const handleResetToGenerated = () => {
    if (currentConversationId) {
      // Clear custom prompt to fall back to generated
      dispatch(updateSystemPrompt({ 
        conversationId: currentConversationId, 
        systemPrompt: undefined
      }));
      
      // Update edit text to generated prompt
      const toolDefs = listToolDefs();
      const devProfile = state.dev.profiles[currentConversationId] || state.dev.globalDefaults;
      const useXmlPrompt = devProfile.defaults.useOllamaXmlPrompt;
      const generatedPrompt = hasItems(toolDefs) && useXmlPrompt
        ? buildOllamaToolingSystemPrompt(toolDefs as any)
        : '';
      setEditText(generatedPrompt);
    }
  };

  if (!editing) {
    return (
      <Flex justify="end" gap="1">
        {isCustom && (
          <Button size="1" variant="ghost" onClick={handleResetToGenerated}>
            <RotateCcw size={12} />
            Reset to Generated
          </Button>
        )}
        <Button size="1" variant="ghost" onClick={() => setEditing(true)}>
          <Edit2 size={12} />
          Edit System Prompt
        </Button>
      </Flex>
    );
  }

  return (
    <Box>
      <TextArea
        value={editText}
        onChange={(e) => setEditText(e.target.value)}
        style={{ 
          width: '100%',
          fontFamily: 'var(--font-family)',
          fontSize: '12px',
          minHeight: '120px',
          marginBottom: '8px'
        }}
        rows={6}
      />
      <Flex gap="1" justify="end">
        <Button size="1" onClick={handleSaveEdit}>
          <Save size={12} />
        </Button>
        <Button size="1" variant="soft" onClick={handleCancelEdit}>
          <X size={12} />
        </Button>
      </Flex>
    </Box>
  );
};
