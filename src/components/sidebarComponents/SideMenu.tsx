// Main sidebar container component

import { Flex, Box, Text, Button, ScrollArea } from "@radix-ui/themes";
import { ChevronRight, Plus, Settings } from "lucide-react";
import { useMemo } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { createConversation, switchConversation } from "../../store/chatSlice";
import { updateAppearance } from "../../store/settingsSlice";
import { ChatItem } from "./ChatItem";
import { useResizeHandle } from "./ResizeHandle";
import { hasItems } from "../../lib/ramda-utils";
// Note: remove unused alias of useMemo (leftover from experimentation)
import { selectAeon, createAeon } from "../../store/aeonsSlice";
import { setView } from "../../store/uiSlice";
import { AeonItem } from "./AeonItem";

const ROW_HEIGHT_PX = 36; // approximate row height for chat items
const MAX_VISIBLE_ROWS = 7;

export const SideMenu = () => {
  const dispatch = useAppDispatch();
  const { conversations, currentConversationId } = useAppSelector((s) => s.chat);

  const { settings } = useAppSelector((s) => s.settings);
  const expanded = settings.appearance.sidebarExpanded ?? false;
  const aeonsExpanded = settings.appearance.aeonsExpanded ?? false;
  const sidebarWidth = settings.appearance.sidebarWidth ?? 240;

  const { onResizeStart } = useResizeHandle({ sidebarWidth });

  const chats = useMemo(() => {
    return Object.values(conversations)
      .sort((a, b) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime());
  }, [conversations]);

  const hasChats = hasItems(chats);
  const maxHeight = ROW_HEIGHT_PX * MAX_VISIBLE_ROWS;

  return (
    <Box 
      width="var(--size-sidebar)" 
      height="100%"
      style={{ 
        borderRight: "1px solid var(--gray-6)",
        padding: "var(--space-page-y) calc(var(--space-page-x) - 12px)",
        backgroundColor: "var(--gray-2)",
        position: "relative",
        display: "flex",
        flexDirection: "column"
      }}
    >
      {/* Main content area */}
      <Box style={{ flex: 1 }}>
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
          <Flex align="center" gap="2">
            <Text size="3" weight="bold">Chats</Text>
            <Button
              variant="ghost"
              size="1"
              onClick={() => dispatch(createConversation(undefined))}
              title="New chat"
              style={{ 
                padding: 4, 
                marginLeft: 8,
                border: "1px solid var(--gray-5)",
                borderRadius: 4
              }}
            >
              <Plus size={14} />
            </Button>
          </Flex>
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
                  {chats.map((c) => (
                    <ChatItem
                      key={c.id}
                      conversation={c}
                      isActive={c.id === currentConversationId}
                      onSwitch={() => dispatch(switchConversation(c.id))}
                    />
                  ))}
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

      {/* Aeons group container */}
      <Box style={{ 
        border: "1px solid var(--gray-6)", 
        borderRadius: 8, 
        overflow: "hidden", 
        backgroundColor: "var(--gray-3)", 
        marginBottom: 8
      }}>
        {/* Header row */}
        <Flex align="center" justify="between" style={{ padding: "6px 8px" }}>
          <Flex align="center" gap="2">
            <Text size="3" weight="bold">Aeons</Text>
            <Button
              variant="ghost"
              size="1"
              onClick={() => {
                dispatch(createAeon(undefined));
                dispatch(setView('aeon'));
              }}
              title="New aeon"
              style={{ 
                padding: 4, 
                marginLeft: 8,
                border: "1px solid var(--gray-5)",
                borderRadius: 4
              }}
            >
              <Plus size={14} />
            </Button>
          </Flex>
          <Button
            variant="ghost"
            size="1"
            onClick={() => dispatch(updateAppearance({ aeonsExpanded: !aeonsExpanded }))}
            aria-label={aeonsExpanded ? "Collapse aeons" : "Expand aeons"}
            title={aeonsExpanded ? "Collapse" : "Expand"}
            style={{ padding: 6 }}
          >
            <ChevronRight size={16} style={{ transform: aeonsExpanded ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 120ms ease" }} />
          </Button>
        </Flex>

        {/* Aeons list */}
        {aeonsExpanded && (
          <AeonsList />
        )}
      </Box>
      </Box>

      {/* Settings button at bottom */}
      <Flex justify="center" align="center" style={{ marginTop: "auto", paddingTop: 8 }}>
        <Button
          variant="ghost"
          size="2"
          onClick={() => dispatch(setView('settings'))}
        >
          <Button variant="outline" size="2" style={{ width: "100%", justifyContent: "center" }}>
            <Settings size={16} />
            <Text size="2">Settings</Text>
          </Button>
        </Button>
      </Flex>
      
      {/* Right edge resizer gutter */}
      <Box
        onMouseDown={onResizeStart}
        style={{
          position: 'absolute',
          top: 0,
          right: -3,
          width: 6,
          height: '100%',
          cursor: 'col-resize',
          background: 'transparent'
        }}
        title="Drag to resize"
      />
    </Box>
  );
};

const AeonsList = () => {
  const dispatch = useAppDispatch();
  const aeons = useAppSelector((s) => s.aeons.aeons);
  const selected = useAppSelector((s) => s.aeons.selectedAeonId);
  const items = Object.values(aeons).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  const hasAeons = items.length > 0;
  const maxHeight = 36 * 7;
  if (!hasAeons) {
    return (
      <Box style={{ borderTop: "1px solid var(--gray-6)", backgroundColor: "var(--gray-2)" }}>
        <Flex direction="column" align="center" justify="center" style={{ gap: 8, padding: 10 }}>
          <Text size="2" color="gray">No aeons yet</Text>
        </Flex>
      </Box>
    );
  }
  return (
    <Box style={{ borderTop: "1px solid var(--gray-6)", backgroundColor: "var(--gray-2)" }}>
      <ScrollArea type="scroll" scrollbars="vertical" style={{ maxHeight, padding: "4px" }}>
        <Flex direction="column" gap="1" width="calc(100% - 8px)">
          {items.map((a) => (
            <AeonItem
              key={a.id}
              aeon={a}
              isActive={a.id === selected}
              onSelect={() => { dispatch(selectAeon(a.id)); dispatch(setView('aeon')); }}
            />
          ))}
        </Flex>
      </ScrollArea>
    </Box>
  );
};
