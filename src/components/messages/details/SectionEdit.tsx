import { Box, Button, Flex, TextArea } from "@radix-ui/themes";
import { Edit2, Save, X } from "lucide-react";
import { useState } from "react";
import { useAppDispatch } from "../../../store/hooks";
import { devUpdateMessage } from "../../../store/chatSlice";
import type { Message } from "../../../store/chatSlice";

interface SectionEditProps {
  message: Message;
}

export const SectionEdit = ({ message }: SectionEditProps) => {
  const dispatch = useAppDispatch();
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(message.text);
  
  const handleSaveEdit = () => {
    dispatch(devUpdateMessage({ 
      id: message.id, 
      changes: { text: editText } 
    }));
    setEditing(false);
  };
  
  const handleCancelEdit = () => {
    setEditText(message.text);
    setEditing(false);
  };

  if (!editing) {
    return (
      <Flex justify="end">
        <Button size="1" variant="ghost" onClick={() => setEditing(true)}>
          <Edit2 size={12} />
          Edit
        </Button>
      </Flex>
    );
  }

  return (
    <Box>
      <TextArea
        value={editText}
        onChange={(e) => setEditText(e.target.value)}
        style={{ 
          width: '100%',
          fontFamily: 'var(--font-family)',
          fontSize: '14px',
          minHeight: '60px',
          marginBottom: '8px'
        }}
        rows={3}
      />
      <Flex gap="1" justify="end">
        <Button size="1" onClick={handleSaveEdit}>
          <Save size={12} />
        </Button>
        <Button size="1" variant="soft" onClick={handleCancelEdit}>
          <X size={12} />
        </Button>
      </Flex>
    </Box>
  );
};
