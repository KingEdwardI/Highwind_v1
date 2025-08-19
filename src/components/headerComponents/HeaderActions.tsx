// Header actions dropdown component

import { DropdownMenu, Button } from "@radix-ui/themes";
import { Settings, Hammer, FileJson, Syringe, Trash2 } from "lucide-react";
import { useState } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { clearMessages } from "../../store/chatSlice";
import { ToolsModalNew } from "../ToolsModalNew";
import { SystemPromptDialog } from "./SystemPromptDialog";

export const HeaderActions = () => {
  const [devMenuOpen, setDevMenuOpen] = useState(false);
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

  const handleClearMessages = () => {
    dispatch(clearMessages());
  };

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          <Button variant="outline" size="2" title="Actions">
            <Settings size={16} />
          </Button>
        </DropdownMenu.Trigger>
        
        <DropdownMenu.Content align="end" style={{ minWidth: 200 }}>
          <DropdownMenu.Item onSelect={() => setDevMenuOpen(true)}>
            <Hammer size={14} style={{ marginRight: '8px' }} />
            Dev Menu
          </DropdownMenu.Item>
          
          <DropdownMenu.Separator style={{ margin: '4px 0', borderTop: '1px solid var(--gray-7)' }} />
          
          <DropdownMenu.Item onSelect={() => setSystemPromptOpen(true)}>
            <Syringe size={14} style={{ marginRight: '8px' }} />
            System Prompt
          </DropdownMenu.Item>
          
          <DropdownMenu.Item onSelect={handleCopyConversation}>
            <FileJson size={14} style={{ marginRight: '8px' }} />
            Copy JSON
          </DropdownMenu.Item>
          
          <DropdownMenu.Separator style={{ margin: '4px 0', borderTop: '1px solid var(--gray-7)' }} />
          
          <DropdownMenu.Item onSelect={handleClearMessages} style={{ color: 'var(--red-11)' }}>
            <Trash2 size={14} style={{ marginRight: '8px' }} />
            Clear Chat
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>

      <ToolsModalNew 
        open={devMenuOpen} 
        onOpenChange={setDevMenuOpen} 
      />
      
      <SystemPromptDialog 
        isOpen={systemPromptOpen}
        onOpenChange={setSystemPromptOpen}
      />
    </>
  );
};
