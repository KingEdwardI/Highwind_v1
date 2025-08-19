// Header action buttons component

import { Flex, Button } from "@radix-ui/themes";
import { Plus, Hammer, FileJson, Syringe } from "lucide-react";
import { useState } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { createConversation } from "../../store/chatSlice";
import { ToolsModal } from "../ToolsModal";
import { HoldToClear } from "./HoldToClear";
import { SystemPromptDialog } from "./SystemPromptDialog";

export const HeaderActions = () => {
  const [toolsModalOpen, setToolsModalOpen] = useState(false);
  const [systemPromptOpen, setSystemPromptOpen] = useState(false);

  const dispatch = useAppDispatch();
  const { messages, currentConversationId, conversations } = useAppSelector((s) => s.chat);

  const handleCopyConversation = async () => {
    try {
      const conv = currentConversationId ? conversations[currentConversationId] : null;
      const payload = conv ?? { id: 'current', messages };
      const text = JSON.stringify(payload, null, 2);
      await navigator.clipboard.writeText(text);
      // Could add a toast notification here
    } catch (error) {
      console.error('Failed to copy conversation:', error);
    }
  };

  return (
    <>
      <Flex gap="2">
        <Button
          variant="outline"
          size="2"
          onClick={() => dispatch(createConversation(undefined))}
          title="New conversation"
        >
          <Plus size={14} />
        </Button>

        <Button
          variant="outline"
          size="2"
          onClick={() => setToolsModalOpen(true)}
          title="Tools"
        >
          <Hammer size={14} />
        </Button>

        <Button
          variant="outline"
          size="2"
          onClick={handleCopyConversation}
          title="Copy conversation as JSON"
        >
          <FileJson size={14} />
        </Button>

        <Button
          variant="outline"
          size="2"
          onClick={() => setSystemPromptOpen(true)}
          title="System prompt"
        >
          <Syringe size={14} />
        </Button>

        <HoldToClear />
      </Flex>

      <ToolsModal 
        open={toolsModalOpen} 
        onOpenChange={setToolsModalOpen} 
      />
      
      <SystemPromptDialog 
        isOpen={systemPromptOpen}
        onOpenChange={setSystemPromptOpen}
      />
    </>
  );
};
