import { Flex, DropdownMenu, Button, Text, Box, Callout, Dialog, TextArea } from "@radix-ui/themes";
import { ChevronDown, Cpu, Trash2, Plus, Hammer, FileJson, Syringe } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { requestOllamaModels, groupOllamaModels } from "../store/modelsSlice";
import axios from "axios";
import { setSelectedModel, clearMessages, createConversation, insertSystemMessage } from "../store/chatSlice";
import { OLLAMA_PORT, OLLAMA_BASE_URL } from "../lib/config";
import { ToolsModal } from "./ToolsModal";

type HeaderProps = {
  onSelectionChange?: (value: string) => void;
};

type ModelItem = { name: string; provider: "OpenAI" | "Ollama" };

const mono = 'Fira Code, SF Mono, Monaco, Cascadia Code, Roboto Mono, monospace';

const Header = ({ 
  onSelectionChange 
}: HeaderProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [toolsModalOpen, setToolsModalOpen] = useState(false);
  const [systemPromptOpen, setSystemPromptOpen] = useState(false);
  const [systemPromptInput, setSystemPromptInput] = useState("");

  const dispatch = useAppDispatch();
  const { ollamaModels, isLoading } = useAppSelector((s) => s.models);
  const ollamaError = useAppSelector((s) => s.models.error);
  const { selectedModel, messages, currentConversationId, conversations } = useAppSelector((s) => s.chat);
  const { settings } = useAppSelector((s) => s.settings);

  // Find the last message with a model field in the current conversation
  const getLastActiveMessageModel = useMemo(() => {
    // Look for the most recent message that has a valid, non-error model
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (message.model && message.model !== 'Error') {
        return message.model;
      }
    }
    // Fallback to the conversation's selected model if no valid model found
    return selectedModel;
  }, [messages, selectedModel]);

  // Removed DEV badge indicator – no longer showing when profile differs from defaults

  useEffect(() => {
    // fire once on mount
    dispatch(requestOllamaModels());
  }, [dispatch]);

  const openaiStatic: ModelItem[] = [
    { name: "gpt-4o-mini", provider: "OpenAI" },
    { name: "gpt-4o", provider: "OpenAI" },
    { name: "gpt-4-turbo", provider: "OpenAI" },
  ];

  const ollamaGroups = useMemo(() => {
    if (!ollamaModels || ollamaModels.length === 0) {
      return [{ name: "Llama", models: ["llama2"] }];
    }
    return groupOllamaModels(ollamaModels);
  }, [ollamaModels]);

  // Determine the provider for a given model name
  const getModelProvider = useMemo(() => {
    const openaiStatic = ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo'];
    return (modelName: string): "OpenAI" | "Ollama" => {
      return openaiStatic.includes(modelName) ? "OpenAI" : "Ollama";
    };
  }, []);

  // Create the selected model item based on the last active message model
  const selectedModelItem = useMemo((): ModelItem => {
    const modelName = getLastActiveMessageModel;
    return {
      name: modelName,
      provider: getModelProvider(modelName)
    };
  }, [getLastActiveMessageModel, getModelProvider]);

  const [selected, setSelected] = useState<ModelItem>({ name: "llama2", provider: "Ollama" });

  // Sync local selected state when the last active message model changes
  useEffect(() => {
    setSelected(selectedModelItem);
  }, [selectedModelItem]);

  const handlePick = (item: ModelItem) => {
    setSelected(item);
    onSelectionChange?.(item.name);
    // also set in store for the generator
    dispatch(setSelectedModel(item.name));
  };

  const openai = openaiStatic;
  const ollama = ollamaGroups.flatMap(group => 
    group.models.map(name => ({ name, provider: "Ollama" as const }))
  );

  const knownOllamaSet = new Set(ollama.map(m => m.name));

  const pullModel = async (model: string) => {
    try {
      await axios.post(`${OLLAMA_BASE_URL}/api/pull`, { name: model });
      dispatch(requestOllamaModels());
    } catch (e) {
      console.error('Failed to initiate pull', e);
    }
  };

  const handleCopyConversation = async () => {
    try {
      const conv = currentConversationId ? conversations[currentConversationId] : null;
      const payload = conv ?? { id: 'current', messages };
      const text = JSON.stringify(payload, null, 2);
      await navigator.clipboard.writeText(text);
    } catch (e) {
      console.error('Failed to copy conversation JSON', e);
    }
  };

  // Press-and-hold clear button with circular progress indicator
  const HoldToClear = () => {
    const holdMs = 2000;
    const [progress, setProgress] = useState(0);
    const frameRef = useRef<number | null>(null);
    const startRef = useRef<number | null>(null);
    const triggeredRef = useRef(false);

    const stop = () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
      startRef.current = null;
      triggeredRef.current = false;
      setProgress(0);
    };

    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now;
      const elapsed = now - startRef.current;
      const p = Math.min(1, elapsed / holdMs);
      setProgress(p);
      if (p >= 1 && !triggeredRef.current) {
        triggeredRef.current = true;
        dispatch(clearMessages());
        stop();
        return;
      }
      frameRef.current = requestAnimationFrame(tick);
    };

    const start = () => {
      if (frameRef.current !== null) return;
      frameRef.current = requestAnimationFrame(tick);
    };

    const radius = 9;
    const circumference = 2 * Math.PI * radius;

    return (
      <Box style={{ position: 'relative' }} onContextMenu={(e) => e.preventDefault()}>
        <Button
          size="2"
          variant="soft"
          color="red"
          onMouseDown={start}
          onMouseUp={stop}
          onMouseLeave={stop}
          onTouchStart={start}
          onTouchEnd={stop}
          style={{ paddingLeft: 10, paddingRight: 10 }}
          title="Press and hold to clear chat"
        >
          <Trash2 size={16} />
        </Button>
        <svg
          width="26"
          height="26"
          viewBox="0 0 26 26"
          style={{ position: 'absolute', right: -6, top: -6, pointerEvents: 'none' }}
        >
          <circle
            cx="13"
            cy="13"
            r={radius}
            stroke="var(--red-9)"
            strokeWidth="2"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            strokeLinecap="round"
          />
        </svg>
      </Box>
    );
  };

  return (
    <Flex 
      align="center"
      justify="between"
      style={{ 
        padding: "0 var(--space-page-x)",
        height: "var(--size-header)",
        borderBottom: "1px solid var(--gray-6)",
        backgroundColor: "var(--gray-2)"
      }}
    >
      <Flex align="center" gap="2">
        <Button
          variant="soft"
          size="2"
          onClick={() => dispatch(createConversation(undefined))}
          title="New chat"
          style={{ paddingLeft: 10, paddingRight: 10 }}
        >
          <Plus size={16} />
        </Button>

        <DropdownMenu.Root open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenu.Trigger style={{ justifyContent: "flex-start" }}>
          <Button variant="surface" style={{ backgroundColor: "var(--dropdown-bg)", paddingTop: "24px", paddingBottom: "24px", width: "200px", border: "1px solid var(--dropdown-border)", color: "var(--dropdown-text)" }}>
            <Flex align="center" justify="between" style={{ width: "100%" }}>
              <Flex align="center" gap="2">
                <Cpu size={16} />
                <Flex direction="column" align="start" style={{ lineHeight: 1 }}>
                  <Text size="2" weight="medium" style={{ fontFamily: mono }}>
                    {selected.name}
                  </Text>
                  <Text size="1" color="gray">
                    {selected.provider}
                  </Text>
                </Flex>
              </Flex>
              <ChevronDown size={14} />
            </Flex>
          </Button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Content sideOffset={6}>
          <DropdownMenu.RadioGroup
            value={selected.name}
            onValueChange={(value) => {
              const item = ollama.find((m) => m.name === value) || openai.find((m) => m.name === value);
              if (item) handlePick(item);
            }}
          >
            <DropdownMenu.Label style={{ marginLeft: '-12px'}}>OpenAI</DropdownMenu.Label>
            {openai.map((item) => (
              <DropdownMenu.RadioItem key={item.name} value={item.name}>
                <Text style={{ fontFamily: mono }}>{item.name}</Text>
              </DropdownMenu.RadioItem>
            ))}

            <DropdownMenu.Separator />

            {ollamaGroups.map((group) => (
              <div key={group.name}>
                <DropdownMenu.Label style={{ marginLeft: '-12px'}}>{group.name}{isLoading ? ' (loading...)' : ''}</DropdownMenu.Label>
                {group.models.map((modelName) => (
                  <DropdownMenu.RadioItem key={modelName} value={modelName}>
                    <Flex align="center" justify="between" style={{ width: '100%', gap: 8 }}>
                      <Text style={{ fontFamily: mono }}>{modelName}</Text>
                      {!knownOllamaSet.has(modelName) && (
                        <Button size="1" variant="soft" onClick={(e) => { e.stopPropagation(); pullModel(modelName); }}>
                          Pull
                        </Button>
                      )}
                    </Flex>
                  </DropdownMenu.RadioItem>
                ))}
                {/* Quick pull button when model not present is handled outside. */}
                {group.name !== ollamaGroups[ollamaGroups.length - 1]?.name && <DropdownMenu.Separator />}
              </div>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
      {ollamaError && (
        <Box style={{ marginLeft: 8 }}>
          <Callout.Root size="1" color="red" style={{ padding: '4px 8px' }}>
            <Callout.Icon>
              <Cpu size={12} />
            </Callout.Icon>
            <Callout.Text>
              <Flex align="center" gap="2">
                <Text size="1">Ollama unavailable on :{OLLAMA_PORT}</Text>
                <Button size="1" variant="soft" onClick={() => dispatch(requestOllamaModels())}>Retry</Button>
              </Flex>
            </Callout.Text>
          </Callout.Root>
        </Box>
      )}
      <Button
        size="2"
        variant="soft"
        onClick={() => setToolsModalOpen(true)}
        style={{
          backgroundColor: "var(--blue-4)",
          border: "1px solid var(--blue-7)",
          color: "var(--blue-12)",
          marginLeft: 8
        }}
      >
        <Hammer size={16} />
      </Button>

      <Button
        size="2"
        variant="soft"
        onClick={() => {
          // Pre-populate with default prompt if available
          setSystemPromptInput(settings.chat.systemMessage.defaultPrompt || "You are a helpful AI assistant.");
          setSystemPromptOpen(true);
        }}
        title="Inject system message"
        style={{
          backgroundColor: "var(--green-4)",
          border: "1px solid var(--green-7)",
          color: "var(--green-12)",
          marginLeft: 8
        }}
      >
        <Syringe size={16} />
      </Button>
      
      {/* DEV badge removed by design */}
      </Flex>
      <Flex align="center" gap="2">
        <Button
          size="2"
          variant="soft"
          onClick={handleCopyConversation}
          title="Copy current conversation JSON"
          style={{ paddingLeft: 10, paddingRight: 10 }}
        >
          <FileJson size={16} />
        </Button>
        <HoldToClear />
      </Flex>
      <ToolsModal
        open={toolsModalOpen}
        onOpenChange={setToolsModalOpen}
      />
      
      {/* System Message Injection Dialog */}
      <Dialog.Root open={systemPromptOpen} onOpenChange={setSystemPromptOpen}>
        <Dialog.Content
          style={{
            maxWidth: '480px',
            padding: '24px',
            backgroundColor: 'var(--gray-2)',
            border: '1px solid var(--gray-6)',
          }}
        >
          <Dialog.Title style={{ marginBottom: '16px' }}>
            Inject System Message
          </Dialog.Title>
          
          <Text size="2" color="gray" style={{ display: 'block', marginBottom: '12px' }}>
            Enter a system message to inject into the current conversation:
          </Text>
          
          <TextArea
            placeholder="You are a helpful AI assistant with expertise in..."
            value={systemPromptInput}
            onChange={(e) => setSystemPromptInput(e.target.value)}
            rows={4}
            style={{ 
              width: '100%', 
              marginBottom: '16px',
              resize: 'vertical'
            }}
          />
          
          <Flex gap="2" justify="end">
            <Button 
              variant="outline"
              onClick={() => setSystemPromptOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={() => {
                if (systemPromptInput.trim()) {
                  dispatch(insertSystemMessage({ 
                    content: systemPromptInput.trim(),
                    replaceExisting: false 
                  }));
                  setSystemPromptOpen(false);
                }
              }}
              disabled={!systemPromptInput.trim()}
            >
              Inject
            </Button>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>
    </Flex>
  );
};

export { Header };
