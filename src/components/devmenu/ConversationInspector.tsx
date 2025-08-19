import { Box, Button, Flex, TextArea, TextField, Select, Text } from '@radix-ui/themes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { devSetMessages, devInsertMessageAt, devRemoveMessage, type Message } from '../../store/chatSlice';
import SectionCard from './SectionCard';
import { useState } from 'react';

const asJson = (value: unknown) => JSON.stringify(value, null, 2);

const ConversationInspector = () => {
  const dispatch = useAppDispatch();
  const messages = useAppSelector(s => s.chat.messages);
  const [editor, setEditor] = useState(asJson(messages));

  const handleApply = () => {
    try {
      const parsed = JSON.parse(editor) as Message[];
      dispatch(devSetMessages(parsed));
    } catch (e) {
      // eslint-disable-next-line no-alert
      alert('Invalid JSON');
    }
  };

  const handleRefresh = () => setEditor(asJson(messages));

  return (
    <SectionCard title="Conversation Inspector">
      <Box className="inspector-content" style={{ display: 'flex', flexDirection: 'column', minHeight: 0, height: '100%' }}>
        <Text size="1" color="gray">Edit conversation messages JSON below. Changes apply immediately to the active conversation.</Text>
        <Box style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0, flex: 1 }}>
          <Box style={{ flex: 1, minHeight: 0 }}>
            <TextArea
              value={editor}
              onChange={(e) => setEditor(e.target.value)}
              style={{ fontFamily: 'var(--font-family)', height: '100%', width: '100%', resize: 'none' }}
            />
          </Box>
          <Flex gap="2" justify="end">
            <Button variant="soft" onClick={handleRefresh}>Load current</Button>
            <Button onClick={handleApply}>Apply</Button>
          </Flex>
        </Box>

        <Box style={{ borderTop: '1px solid var(--gray-6)', marginTop: 8, paddingTop: 8 }}>
          <Text size="2">Quick edit</Text>
          <Flex align="center" gap="2" wrap="wrap" style={{ marginTop: 8 }}>
            <QuickInsert onInsert={(index, msg) => dispatch(devInsertMessageAt({ index, message: msg }))} />
            <QuickRemove onRemove={(id) => dispatch(devRemoveMessage(id))} />
          </Flex>
        </Box>
      </Box>
    </SectionCard>
  );
};

const QuickInsert = ({ onInsert }: { onInsert: (index: number, msg: Message) => void }) => {
  const [index, setIndex] = useState('0');
  const [text, setText] = useState('Hello');
  const [author, setAuthor] = useState<'user' | 'assistant' | 'system' | 'tool'>('assistant');
  return (
    <Flex align="center" gap="2" wrap="wrap" style={{ width: '100%' }}>
      <Text size="1" color="gray">Insert at</Text>
      <TextField.Root value={index} onChange={(e) => setIndex((e.target as HTMLInputElement).value)} style={{ width: 64 }} />
      <Select.Root value={author} onValueChange={(v) => setAuthor(v as 'user' | 'assistant' | 'system' | 'tool')}>
        <Select.Trigger style={{ width: 120 }} />
        <Select.Content>
          <Select.Item value="assistant">assistant</Select.Item>
          <Select.Item value="user">user</Select.Item>
          <Select.Item value="system">system</Select.Item>
          <Select.Item value="tool">tool</Select.Item>
        </Select.Content>
      </Select.Root>
      <TextField.Root value={text} onChange={(e) => setText((e.target as HTMLInputElement).value)} style={{ width: 'min(320px, 100%)' }} />
      <Button
        size="1"
        onClick={() => onInsert(parseInt(index || '0', 10) || 0, {
          id: `${Date.now()}`,
          text,
          isUser: author === 'user',
          timestamp: new Date().toISOString(),
          kind: author === 'system' ? 'system' : author === 'tool' ? 'tool' : 'chat',
          status: 'sent'
        })}
      >Insert</Button>
    </Flex>
  );
};

const QuickRemove = ({ onRemove }: { onRemove: (id: string) => void }) => {
  const [id, setId] = useState('');
  return (
    <Flex align="center" gap="2" wrap="wrap" style={{ width: '100%' }}>
      <Text size="1" color="gray">Remove id</Text>
      <TextField.Root value={id} onChange={(e) => setId((e.target as HTMLInputElement).value)} style={{ width: 'min(320px, 100%)' }} />
      <Button size="1" variant="soft" color="red" onClick={() => id && onRemove(id)}>Remove</Button>
    </Flex>
  );
};

export default ConversationInspector;


