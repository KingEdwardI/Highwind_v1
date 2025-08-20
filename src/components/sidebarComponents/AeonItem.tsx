import { Box, Text, Flex, IconButton, Tooltip } from "@radix-ui/themes";
import { Plus } from "lucide-react";
import { useAppDispatch } from "../../store/hooks";
import { startChatFromAeon } from "../../store/aeonsSlice";

type AeonItemProps = {
  aeon: { id: string; name: string; icon?: string };
  isActive: boolean;
  onSelect: () => void;
};

const ROW_HEIGHT_PX = 36;

export const AeonItem = ({ aeon, isActive, onSelect }: AeonItemProps) => {
  const dispatch = useAppDispatch();
  const handleNewChat = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(startChatFromAeon({ aeonId: aeon.id }));
  };
  return (
    <Box
      style={{
        height: ROW_HEIGHT_PX,
        padding: "0 8px",
        borderRadius: 4,
        backgroundColor: isActive ? "var(--gray-4)" : "var(--gray-3)",
        cursor: "pointer",
        transition: "background-color 120ms ease",
        display: "flex",
        alignItems: "center",
        boxSizing: "border-box",
        minWidth: 0,
        width: "100%",
        position: "relative"
      }}
      onClick={onSelect}
      onMouseEnter={(e) => {
        const actions = e.currentTarget.querySelector('.aeon-actions') as HTMLElement;
        if (actions) actions.style.opacity = '1';
      }}
      onMouseLeave={(e) => {
        const actions = e.currentTarget.querySelector('.aeon-actions') as HTMLElement;
        if (actions) actions.style.opacity = '0';
      }}
    >
      <Box style={{ minWidth: 0, flex: 1, paddingRight: 8 }}>
        <Flex align="center" gap="2">
          {aeon.icon && (
            <span aria-hidden="true" style={{ width: 16, textAlign: 'center' }}>{aeon.icon}</span>
          )}
          <Text
            size="2"
            style={{
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              display: "block"
            }}
          >
            {aeon.name}
          </Text>
        </Flex>
      </Box>

      <Flex className="aeon-actions" gap="1" style={{ opacity: 0, transition: 'opacity 120ms ease' }}>
        <Tooltip content="New chat with this Aeon">
          <IconButton size="1" variant="ghost" onClick={handleNewChat} style={{ width: 20, height: 20 }}>
            <Plus size={12} />
          </IconButton>
        </Tooltip>
      </Flex>
    </Box>
  );
};


