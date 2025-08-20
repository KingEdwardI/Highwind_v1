// Editable conversation title component

import { Box, Text, TextField } from "@radix-ui/themes";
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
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
    <Box
      style={{
        position: "relative",
        cursor: currentConversation ? "pointer" : "default",
        padding: "8px 12px",
        borderRadius: "6px",
        transition: "all 200ms cubic-bezier(0.4, 0, 0.2, 1)",
        minWidth: "200px",
        maxWidth: "400px",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        border: "1px solid transparent",
        background: "transparent"
      }}
      onClick={handleStartEdit}
      title={currentConversation ? "Click to edit conversation title" : undefined}
      onMouseEnter={(e) => {
        if (currentConversation) {
          e.currentTarget.style.background = "var(--gray-3)";
          e.currentTarget.style.borderColor = "var(--gray-6)";
          e.currentTarget.style.transform = "translateY(-1px)";
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "transparent";
        e.currentTarget.style.borderColor = "transparent";
        e.currentTarget.style.transform = "translateY(0)";
      }}
    >
      <Text
        size="3"
        weight="bold"
        style={{
          color: "var(--gray-12)",
          letterSpacing: "-0.01em",
          lineHeight: 1.4
        }}
      >
        {displayTitle}
      </Text>
      
      {/* Custom underline with gradient */}
      <Box
        style={{
          position: "absolute",
          bottom: "6px",
          left: "12px",
          right: "12px",
          height: "2px",
          background: "linear-gradient(90deg, var(--gray-8) 0%, var(--gray-6) 50%, var(--gray-8) 100%)",
          borderRadius: "1px",
          opacity: currentConversation ? 0.8 : 0.4,
          transition: "opacity 200ms ease"
        }}
      />
      
      {/* Subtle glow on hover */}
      {currentConversation && (
        <Box
          style={{
            position: "absolute",
            bottom: "6px",
            left: "12px",
            right: "12px",
            height: "2px",
            background: "linear-gradient(90deg, var(--blue-8) 0%, var(--blue-6) 50%, var(--blue-8) 100%)",
            borderRadius: "1px",
            opacity: 0,
            filter: "blur(1px)",
            transition: "opacity 200ms ease"
          }}
          onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => {
            e.currentTarget.style.opacity = "0.6";
          }}
          onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => {
            e.currentTarget.style.opacity = "0";
          }}
        />
      )}
    </Box>
  );
};
