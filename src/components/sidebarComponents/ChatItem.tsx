// Individual chat list item component with edit/delete functionality

import { Box, Text, TextField, IconButton, Flex } from "@radix-ui/themes";
import { format, parseISO, isValid as isValidDate } from 'date-fns';
import { Edit3, Check, X } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useAppDispatch } from "../../store/hooks";
import { deleteConversation, renameConversation } from "../../store/chatSlice";
import { setView } from "../../store/uiSlice";
import { HoldToDelete } from "./HoldToDelete";

const ROW_HEIGHT_PX = 36; // approximate row height for chat items

interface ChatItemProps {
  conversation: { id: string; title: string; aeonModified?: boolean };
  isActive: boolean;
  onSwitch: () => void;
}

export const ChatItem = ({ conversation, isActive, onSwitch }: ChatItemProps) => {
  const dispatch = useAppDispatch();
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(conversation.title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSaveRename = () => {
    if (editTitle.trim() && editTitle.trim() !== conversation.title) {
      dispatch(renameConversation({ id: conversation.id, title: editTitle.trim() }));
    }
    setIsEditing(false);
    setEditTitle(conversation.title);
  };

  const handleCancelRename = () => {
    setIsEditing(false);
    setEditTitle(conversation.title);
  };

  const handleDelete = () => {
    dispatch(deleteConversation(conversation.id));
  };

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveRename();
    } else if (e.key === 'Escape') {
      handleCancelRename();
    }
  };

  const handleSwitch = () => {
    onSwitch();
    dispatch(setView('chat'));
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
      onClick={isEditing ? undefined : handleSwitch}
      onMouseEnter={(e) => {
        if (!isEditing) {
          const actions = e.currentTarget.querySelector('.chat-actions') as HTMLElement;
          if (actions) actions.style.opacity = '1';
        }
      }}
      onMouseLeave={(e) => {
        if (!isEditing) {
          const actions = e.currentTarget.querySelector('.chat-actions') as HTMLElement;
          if (actions) actions.style.opacity = '0';
        }
      }}
    >
      <Box style={{ minWidth: 0, flex: 1, paddingRight: 8, position: 'relative' }}>
        {isEditing ? (
          <TextField.Root
            ref={inputRef}
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            size="1"
            style={{ fontSize: '14px' }}
          />
        ) : (
          <Text
            size="2"
            style={{
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              display: "block"
            }}
          >
            {(() => {
              // Support titles that may be prefixed with an emoji/icon followed by a space and an ISO timestamp
              const raw = conversation.title;
              const parts = raw.split(' ');
              const maybeIcon = parts.length > 1 ? parts[0] : '';
              const rest = parts.length > 1 ? parts.slice(1).join(' ') : raw;
              try {
                const date = parseISO(rest);
                if (isValidDate(date)) {
                  return `${maybeIcon ? maybeIcon + ' ' : ''}${format(date, 'PP p')}`;
                }
              } catch {}
              return raw;
            })()}
          </Text>
        )}
        {(!isEditing && conversation.aeonModified) && (
          <span
            title="Modified from Aeon"
            style={{
              position: 'absolute',
              right: 0,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 6,
              height: 6,
              borderRadius: 999,
              background: 'var(--yellow-9)'
            }}
          />
        )}
      </Box>
      
      {isEditing ? (
        <Flex className="chat-actions" gap="1" style={{ opacity: 1 }}>
          <IconButton
            size="1"
            variant="ghost"
            onClick={handleSaveRename}
            style={{ width: 20, height: 20 }}
          >
            <Check size={12} />
          </IconButton>
          <IconButton
            size="1"
            variant="ghost"
            onClick={handleCancelRename}
            style={{ width: 20, height: 20 }}
          >
            <X size={12} />
          </IconButton>
        </Flex>
      ) : (
        <Flex 
          className="chat-actions" 
          gap="1" 
          style={{ 
            opacity: 0, 
            transition: 'opacity 120ms ease'
          }}
        >
          <IconButton
            size="1"
            variant="ghost"
            onClick={handleStartEdit}
            style={{ width: 20, height: 20 }}
          >
            <Edit3 size={12} />
          </IconButton>
          <HoldToDelete onDelete={handleDelete} />
        </Flex>
      )}
    </Box>
  );
};
