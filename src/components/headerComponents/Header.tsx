// Main header wrapper component

import { Flex } from "@radix-ui/themes";
import { ModelSelector } from "./ModelSelector";
import { HeaderActions } from "./HeaderActions";
import { ConversationTitle } from "./ConversationTitle";

type HeaderProps = {
  onSelectionChange?: (value: string) => void;
};

export const Header = ({ onSelectionChange }: HeaderProps) => {
  return (
    <Flex
      justify="between"
      align="center"
      p="3"
      style={{
        borderBottom: "1px solid var(--gray-6)",
        backgroundColor: "var(--gray-1)",
        minHeight: "60px"
      }}
    >
      <Flex align="center" gap="4">
        <ConversationTitle />
        <ModelSelector onSelectionChange={onSelectionChange} />
      </Flex>
      <HeaderActions />
    </Flex>
  );
};
