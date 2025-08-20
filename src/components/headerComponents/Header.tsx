// Main header wrapper component

import { Flex } from "@radix-ui/themes";
import { ModelSelector } from "./ModelSelector";
import { HeaderActions } from "./HeaderActions";
import { ConversationTitle } from "./ConversationTitle";
import { useAppSelector, useAppDispatch } from "../../store/hooks";
import { Button, Text } from "@radix-ui/themes";
import { setView } from "../../store/uiSlice";

type HeaderProps = {
  onSelectionChange?: (value: string) => void;
};

export const Header = ({ onSelectionChange }: HeaderProps) => {
  const view = useAppSelector(s => s.ui.view);
  const dispatch = useAppDispatch();
  return (
    <Flex
      justify="between"
      align="center"
      p="3"
      style={{
        borderBottom: "1px solid var(--gray-6)",
        backgroundColor: view === 'aeon' ? "var(--gray-2)" : "var(--gray-1)",
        minHeight: "60px"
      }}
    >
      <Flex align="center" gap="4">
        {view === 'chat' ? (
          <ConversationTitle />
        ) : (
          <Button size="2" variant="ghost" onClick={() => dispatch(setView('chat'))}>
            <Text size="2">← Back to Chat</Text>
          </Button>
        )}
        {view === 'chat' ? (
          <ModelSelector onSelectionChange={onSelectionChange} />
        ) : null}
      </Flex>
      {view === 'chat' ? <HeaderActions /> : null}
    </Flex>
  );
};
