import { Flex, Box, Text, Button, ScrollArea } from "@radix-ui/themes";
import { ChevronRight, Plus } from "lucide-react";
import { useMemo } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { createConversation, switchConversation } from "../store/chatSlice";
import { updateAppearance } from "../store/settingsSlice";

const ROW_HEIGHT_PX = 36; // approximate row height for chat items
const MAX_VISIBLE_ROWS = 7;

const SideMenu = () => {
  const dispatch = useAppDispatch();
  const { conversations, currentConversationId } = useAppSelector((s) => s.chat);

  const { settings } = useAppSelector((s) => s.settings);
  const expanded = settings.appearance.sidebarExpanded ?? false;

  const chats = useMemo(() => {
    return Object.values(conversations)
      .sort((a, b) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime());
  }, [conversations]);

  const hasChats = chats.length > 0;
  const maxHeight = ROW_HEIGHT_PX * MAX_VISIBLE_ROWS;

  return (
    <Box 
      width="var(--size-sidebar)" 
      height="100%"
      style={{ 
        borderRight: "1px solid var(--gray-6)",
        padding: "var(--space-page-y) calc(var(--space-page-x) - 12px)",
        backgroundColor: "var(--gray-2)"
      }}
    >
      {/* Chats group container */}
      <Box style={{ 
        border: "1px solid var(--gray-6)", 
        borderRadius: 8, 
        overflow: "hidden", 
        backgroundColor: "var(--gray-3)", 
        marginBottom: 8
      }}>
        {/* Header row */}
        <Flex align="center" justify="between" style={{ padding: "6px 8px" }}>
          <Text size="3" weight="bold">Chats</Text>
          <Button
            variant="ghost"
            size="1"
            onClick={() => dispatch(updateAppearance({ sidebarExpanded: !expanded }))}
            aria-label={expanded ? "Collapse chats" : "Expand chats"}
            title={expanded ? "Collapse" : "Expand"}
            style={{ padding: 6 }}
          >
            <ChevronRight size={16} style={{ transform: expanded ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 120ms ease" }} />
          </Button>
        </Flex>

        {/* Chats list (expand/collapse controlled by arrow only) */}
        {expanded && (
          hasChats ? (
            <Box style={{ borderTop: "1px solid var(--gray-6)", backgroundColor: "var(--gray-2)" }}>
              <ScrollArea
                type="scroll"
                scrollbars="vertical"
                style={{ maxHeight, padding: "4px" }}
              >
                <Flex
                  direction="column"
                  gap="1"
                  width="calc(100% - 8px)"
                >
                  {chats.map((c) => {
                    const isActive = c.id === currentConversationId;
                    return (
                      <Box
                        key={c.id}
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
                          width: "100%"
                        }}
                        onClick={() => dispatch(switchConversation(c.id))}
                      >
                        {/* TODO: add model-based icon prefix to each chat item */}
                        <Box
                          style={{
                            minWidth: 0,
                            flex: 1
                          }}
                        >
                          <Text
                            size="2"
                            style={{
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              display: "block"
                            }}
                          >
                            {c.title}
                          </Text>
                        </Box>
                      </Box>
                    );
                  })}
                </Flex>
              </ScrollArea>
            </Box>
          ) : (
            <Box style={{ borderTop: "1px solid var(--gray-6)", backgroundColor: "var(--gray-2)" }}>
              <Flex direction="column" align="center" justify="center" style={{ gap: 8, padding: 10 }}>
                <Text size="2" color="gray">No conversations yet</Text>
                <Button
                  size="2"
                  variant="soft"
                  onClick={() => dispatch(createConversation(undefined))}
                >
                  <Flex align="center" gap="2">
                    <Plus size={14} />
                    <Text size="2">New chat</Text>
                  </Flex>
                </Button>
              </Flex>
            </Box>
          )
        )}
      </Box>
    </Box>
  );
};

export { SideMenu };