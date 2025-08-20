import { Flex } from "@radix-ui/themes";
import { SectionParsed } from "./SectionParsed";
import { SectionEdit } from "./SectionEdit";
import { SectionRaw } from "./SectionRaw";
import { SectionToolCalls } from "./SectionToolCalls";
import { SectionMeta } from "./SectionMeta";
import { SectionActions } from "./SectionActions";
import type { Message } from "../../../store/chatSlice";

interface DetailsQuickProps {
  message: Message;
}

export const DetailsQuick = ({ message }: DetailsQuickProps) => {
  return (
    <Flex direction="column" gap="3">
      {/* Raw output display */}
      <SectionParsed message={message} />
      
      {/* Edit controls */}
      <SectionEdit message={message} />
      
      {/* Raw section (collapsed by default) */}
      <SectionRaw message={message} />
      
      {/* Tool calls section (user & assistant) */}
      <SectionToolCalls message={message} />
      
      {/* General message details */}
      <SectionMeta message={message} />
      
      {/* Actions: Re-run | Split (crash for now) */}
      <SectionActions message={message} />
    </Flex>
  );
};
