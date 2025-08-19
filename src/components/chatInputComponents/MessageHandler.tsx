// Message sending logic for chat input

import { useAppDispatch } from "../../store/hooks";
import { addMessage, insertSystemMessage } from "../../store/chatSlice";
import { invokeTool } from "../../store/toolSlice";
import { parseCommand } from "./CommandParser";

export const useMessageHandler = () => {
  const dispatch = useAppDispatch();

  const handleSendMessage = (message: string) => {
    if (!message.trim()) return;

    const parsed = parseCommand(message);

    switch (parsed.type) {
      case 'tool':
        if (parsed.name && parsed.args !== undefined) {
          const id = Date.now().toString();
          dispatch(invokeTool({ 
            id, 
            name: parsed.name, 
            args: parsed.args, 
            timestamp: new Date().toISOString(), 
            initiatedBy: 'user' 
          }));
        }
        break;

      case 'system':
        if (parsed.content) {
          dispatch(insertSystemMessage({ 
            content: parsed.content,
            replaceExisting: true 
          }));
        }
        break;

      case 'message':
        if (parsed.content) {
          dispatch(addMessage({
            id: Date.now().toString(),
            text: parsed.content,
            isUser: true,
            timestamp: new Date().toISOString(),
            status: 'sending',
          }));
        }
        break;
    }
  };

  return { handleSendMessage };
};
