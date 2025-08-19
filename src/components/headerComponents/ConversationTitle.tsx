// Editable conversation title component

import { Text, TextField } from "@radix-ui/themes";
import { useState, useRef, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { renameConversation } from "../../store/chatSlice";

export const ConversationTitle = () => {
  const dispatch = useAppDispatch();
  const { conversations, currentConversationId } = useAppSelector((s) => s.chat);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const currentConversation = currentConversationId ? conversations[currentConversationId] : null;
  const displayTitle = currentConversation?.title || "No Conversation";

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    if (currentConversation) {
      setEditTitle(currentConversation.title);
    }
  }, [currentConversation]);

  const handleStartEdit = () => {
    if (!currentConversation) return;
    setIsEditing(true);
  };

  const handleSaveRename = () => {
    if (currentConversation && editTitle.trim() && editTitle.trim() !== currentConversation.title) {
      dispatch(renameConversation({ id: currentConversation.id, title: editTitle.trim() }));
    }
    setIsEditing(false);
  };

  const handleCancelRename = () => {
    setIsEditing(false);
    setEditTitle(currentConversation?.title || "");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveRename();
    } else if (e.key === 'Escape') {
      handleCancelRename();
    }
  };

  if (isEditing) {
    return (
      <TextField.Root
        ref={inputRef}
        value={editTitle}
        onChange={(e) => setEditTitle(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleSaveRename}
        size="2"
        style={{ 
          minWidth: "200px",
          maxWidth: "400px"
        }}
      />
    );
  }

  return (
    <Text
      size="3"
      weight="medium"
      style={{
        cursor: currentConversation ? "pointer" : "default",
        padding: "8px 12px",
        borderRadius: "4px",
        transition: "background-color 120ms ease",
        minWidth: "200px",
        maxWidth: "400px",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap"
      }}
      onClick={handleStartEdit}
      title={currentConversation ? "Click to edit conversation title" : undefined}
      onMouseEnter={(e) => {
        if (currentConversation) {
          e.currentTarget.style.backgroundColor = "var(--gray-3)";
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = "transparent";
      }}
    >
      {displayTitle}
    </Text>
  );
};
