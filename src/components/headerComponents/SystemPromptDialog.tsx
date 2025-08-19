// System prompt injection dialog component

import { Dialog, Button, TextArea, Flex } from "@radix-ui/themes";
import { Syringe } from "lucide-react";
import { useState } from "react";
import { useAppDispatch } from "../../store/hooks";
import { insertSystemMessage } from "../../store/chatSlice";

interface SystemPromptDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SystemPromptDialog = ({ isOpen, onOpenChange }: SystemPromptDialogProps) => {
  const [systemPromptInput, setSystemPromptInput] = useState("");
  const dispatch = useAppDispatch();

  const handleInjectSystemPrompt = () => {
    if (systemPromptInput.trim()) {
      dispatch(insertSystemMessage({ 
        content: systemPromptInput.trim(),
        replaceExisting: true 
      }));
      setSystemPromptInput("");
      onOpenChange(false);
    }
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={onOpenChange}>
      <Dialog.Content style={{ maxWidth: '500px' }}>
        <Dialog.Title>System Prompt</Dialog.Title>
        <Dialog.Description size="2" mb="4">
          Inject a system message that will guide the assistant's behavior for this conversation.
        </Dialog.Description>
        
        <TextArea
          placeholder="Enter system instructions..."
          value={systemPromptInput}
          onChange={(e) => setSystemPromptInput(e.target.value)}
          style={{ minHeight: '120px', marginBottom: '16px' }}
        />
        
        <Flex gap="3" mt="4" justify="end">
          <Dialog.Close>
            <Button variant="soft" color="gray">
              Cancel
            </Button>
          </Dialog.Close>
          <Button onClick={handleInjectSystemPrompt} disabled={!systemPromptInput.trim()}>
            <Syringe size={14} />
            Inject
          </Button>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
};
