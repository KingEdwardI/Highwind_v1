import { Flex } from "@radix-ui/themes";
import { SectionParsed } from "./SectionParsed";
import { SectionEditSystemPrompt } from "./SectionEditSystemPrompt";
import { SectionRaw } from "./SectionRaw";
import { SectionToolCalls } from "./SectionToolCalls";
import { SectionMeta } from "./SectionMeta";
import type { Message } from "../../../store/chatSlice";

interface DetailsQuickSystemPromptProps {
  message: Message;
}

export const DetailsQuickSystemPrompt = ({ message }: DetailsQuickSystemPromptProps) => {
  return (
    <Flex direction="column" gap="3">
      {/* Raw output display */}
      <SectionParsed message={message} />
      
      {/* System prompt edit controls */}
      <SectionEditSystemPrompt message={message} />
      
      {/* Raw section (collapsed by default) */}
      <SectionRaw message={message} />
      
      {/* Tool calls section (user & assistant) */}
      <SectionToolCalls message={message} />
      
      {/* General message details */}
      <SectionMeta message={message} />
      
      {/* No actions for system prompts */}
    </Flex>
  );
};
