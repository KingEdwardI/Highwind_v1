import { Box, Button, Flex } from "@radix-ui/themes";
import { RotateCcw, GitBranch } from "lucide-react";
import { useState } from "react";
import type { Message } from "../../../store/chatSlice";

interface SectionActionsProps {
  message: Message;
}

export const SectionActions = ({ message }: SectionActionsProps) => {
  const [crashNow, setCrashNow] = useState(false);

  const handleReRun = () => {
    // Intentionally crash as requested - same as Ctrl+Shift+F7
    setCrashNow(true);
  };

  const handleSplitConvo = () => {
    // Intentionally crash as requested - same as Ctrl+Shift+F7
    setCrashNow(true);
  };

  // Throw during render when requested
  if (crashNow) {
    throw new Error('Re-run and Split Conversation functionality not implemented yet - you asked me to crash here so you don\'t forget!');
  }

  // Only show actions for assistant messages (not user, system, or tool messages)
  if (message.isUser || message.kind === 'system' || message.kind === 'tool') {
    return <Box style={{ height: '1px' }} />;
  }

  return (
    <Flex gap="2" justify="end" style={{ marginTop: '8px' }}>
      <Button size="1" variant="soft" onClick={handleReRun}>
        <RotateCcw size={12} />
        Re-run
      </Button>
      <Button size="1" variant="soft" onClick={handleSplitConvo}>
        <GitBranch size={12} />
        Split Convo
      </Button>
    </Flex>
  );
};
