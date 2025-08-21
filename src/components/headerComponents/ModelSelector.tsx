// Model selection dropdown component

import { DropdownMenu, Button, Text, Box, Callout, Badge } from "@radix-ui/themes";
import { ChevronDown, Cpu, Brain } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { requestOllamaModels, requestOpenAIModels, requestAnthropicModels, groupOllamaModels, groupOpenAIModels, groupAnthropicModels } from "../../store/modelsSlice";
import { setSelectedModel } from "../../store/chatSlice";
import axios from "axios";
import { suggestedOllamaToolModels } from "../../tools/providerAdapters/ollama";
import { OLLAMA_BASE_URL } from "../../lib/config";
import { isEmptyArray, isReasoningModel } from "../../lib/ramda-utils";
import { bumpModelFrecencyGlobal, getFrecentTopGlobal } from "./modelFrecency";

export type ModelItem = { name: string; provider: "OpenAI" | "Anthropic" | "Ollama" };

interface ModelSelectorProps {
  onSelectionChange?: (value: string) => void;
  buttonStyle?: React.CSSProperties;
}

const mono = 'Fira Code, SF Mono, Monaco, Cascadia Code, Roboto Mono, monospace';

export const ModelSelector = ({ onSelectionChange, buttonStyle }: ModelSelectorProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const dispatch = useAppDispatch();
  const { ollamaModels, openaiModels, anthropicModels, ollamaCapabilities, isLoading } = useAppSelector((s) => s.models);
  const ollamaError = useAppSelector((s) => s.models.error);
  const chat = useAppSelector((s) => s.chat);
  const { selectedModel, messages } = chat;

  // Find the last message with a model field in the current conversation
  const getLastActiveMessageModel = useMemo(() => {
    // Look for the most recent message that has a valid, non-error, non-tool model
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (message.model && message.model !== 'Error' && message.model !== 'Tool') {
        return message.model;
      }
    }
    // Fallback to the conversation's selected model if no valid model found
    return selectedModel;
  }, [messages, selectedModel]);

  useEffect(() => {
    // fire once on mount
    dispatch(requestOllamaModels());
    dispatch(requestOpenAIModels());
    dispatch(requestAnthropicModels());
  }, [dispatch]);

  // Group OpenAI models by family, combining static and dynamic
  const openaiGroups = useMemo(() => {
    const staticModels = ["gpt-4o-mini", "gpt-4o", "gpt-4-turbo"];
    const allOpenAIModels = [...staticModels, ...(openaiModels || [])];
    const uniqueModels = Array.from(new Set(allOpenAIModels));
    return groupOpenAIModels(uniqueModels);
  }, [openaiModels]);
  
  const openaiCombined: ModelItem[] = useMemo(() => {
    return openaiGroups.flatMap(group => 
      group.models.map(name => ({ name, provider: "OpenAI" as const }))
    );
  }, [openaiGroups]);

  // Group Anthropic models by family, combining static and dynamic
  const anthropicGroups = useMemo(() => {
    const staticModels = [
      'claude-3-5-sonnet-20241022',
      'claude-3-5-sonnet-20240620', 
      'claude-3-5-haiku-20241022',
      'claude-3-opus-20240229',
      'claude-3-sonnet-20240229',
      'claude-3-haiku-20240307'
    ];
    const allAnthropicModels = [...staticModels, ...(anthropicModels || [])];
    const uniqueModels = Array.from(new Set(allAnthropicModels));
    return groupAnthropicModels(uniqueModels);
  }, [anthropicModels]);
  
  const anthropicCombined: ModelItem[] = useMemo(() => {
    return anthropicGroups.flatMap(group => 
      group.models.map(name => ({ name, provider: "Anthropic" as const }))
    );
  }, [anthropicGroups]);

  const ollamaGroups = useMemo(() => {
    if (!ollamaModels || isEmptyArray(ollamaModels)) {
      return [{ name: "Llama", models: ["llama2"] }];
    }
    return groupOllamaModels(ollamaModels);
  }, [ollamaModels]);

  // Determine the provider for a given model name
  const getModelProvider = useMemo(() => {
    const openaiModelNames = openaiCombined.map(m => m.name);
    const anthropicModelNames = anthropicCombined.map(m => m.name);
    return (modelName: string): "OpenAI" | "Anthropic" | "Ollama" => {
      if (openaiModelNames.includes(modelName)) return "OpenAI";
      if (anthropicModelNames.includes(modelName)) return "Anthropic";
      return "Ollama";
    };
  }, [openaiCombined, anthropicCombined]);

  // Create the selected model item based on the last active message model
  const selectedModelItem = useMemo((): ModelItem => {
    const modelName = getLastActiveMessageModel;
    return {
      name: modelName,
      provider: getModelProvider(modelName)
    };
  }, [getLastActiveMessageModel, getModelProvider]);

  const [selected, setSelected] = useState<ModelItem>({ name: "llama2", provider: "Ollama" });

  useEffect(() => {
    setSelected(selectedModelItem);
  }, [selectedModelItem]);

  const handlePick = (item: ModelItem) => {
    setSelected(item);
    dispatch(setSelectedModel(item.name));
    bumpModelFrecencyGlobal(item.name);
    setIsOpen(false);
    onSelectionChange?.(item.name);
  };

  const openai = openaiCombined;
  const anthropic = anthropicCombined;
  const ollama = ollamaGroups.flatMap(group => 
    group.models.map(name => ({ name, provider: "Ollama" as const }))
  );

  const knownOllamaSet = new Set(ollama.map(m => m.name));

  // Frecency top picks across all models (OpenAI + Anthropic + Ollama) from localStorage
  const frecentTopItems: ModelItem[] = useMemo(() => {
    const candidateNames = Array.from(new Set([
      ...openai.map(m => m.name),
      ...anthropic.map(m => m.name),
      ...ollama.map(m => m.name),
    ]));
    const top = getFrecentTopGlobal(candidateNames, 4);
    return top.map((name) => ({ name, provider: getModelProvider(name) }));
  }, [openai, anthropic, ollama, getModelProvider, isOpen]);

  const pullModel = async (model: string) => {
    try {
      await axios.post(`${OLLAMA_BASE_URL}/api/pull`, { name: model });
      dispatch(requestOllamaModels());
    } catch (error) {
      console.error('Failed to pull model:', error);
    }
  };

  return (
    <DropdownMenu.Root open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenu.Trigger>
        <Button variant="outline" size="2" style={{ fontFamily: mono, ...(buttonStyle || {}) }}>
          <Cpu size={18} />
          <Text size="2">
            {selected?.name || "Select Model"}
          </Text>
          <ChevronDown size={16} />
        </Button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Content align="start" style={{ minWidth: 220 }}>
        {/* Frecency Pinned */}
        {frecentTopItems.length > 0 && (
          <>
            <DropdownMenu.Label>Frecent</DropdownMenu.Label>
            {frecentTopItems.map((item) => (
              <DropdownMenu.Item
                key={`frecent-${item.name}`}
                onSelect={() => handlePick(item)}
                style={{
                  fontFamily: mono,
                  backgroundColor: selected?.name === item.name ? "var(--accent-3)" : undefined,
                }}
              >
                <Text size="2">{item.name}</Text>
                {isReasoningModel(item.name, ollamaCapabilities) && (
                  <Brain size={14} style={{ marginLeft: 'auto', color: 'var(--blue-9)' }} />
                )}
              </DropdownMenu.Item>
            ))}
            <DropdownMenu.Separator style={{ margin: '4px 0', borderTop: '1px solid var(--gray-7)' }} />
          </>
        )}
        {/* Show error if there are issues */}
        {ollamaError && (
          <Box p="2">
            <Callout.Root color="red" size="1">
              <Callout.Text>
                Error: {ollamaError}
              </Callout.Text>
            </Callout.Root>
          </Box>
        )}

        {/* OpenAI Models */}
        <DropdownMenu.Label>OpenAI</DropdownMenu.Label>
        {openaiGroups.map((group) => {
          const hasSelectedModel = group.models.includes(selected?.name || '');
          return (
            <DropdownMenu.Sub key={group.name}>
              <DropdownMenu.SubTrigger
                style={{
                  backgroundColor: hasSelectedModel ? "var(--accent-3)" : undefined,
                  fontWeight: hasSelectedModel ? "500" : undefined,
                }}
              >
                <Text size="2">{group.name}</Text>
              </DropdownMenu.SubTrigger>
              <DropdownMenu.SubContent>
                {group.models.map((modelName) => {
                  const item = { name: modelName, provider: "OpenAI" as const };
                  return (
                    <DropdownMenu.Item
                      key={modelName}
                      onSelect={() => handlePick(item)}
                      style={{
                        fontFamily: mono,
                        backgroundColor: selected?.name === modelName ? "var(--accent-3)" : undefined,
                      }}
                    >
                      <Text size="2">{modelName}</Text>
                      {isReasoningModel(modelName, ollamaCapabilities) && (
                        <Brain size={14} style={{ marginLeft: 'auto', color: 'var(--blue-9)' }} />
                      )}
                    </DropdownMenu.Item>
                  );
                })}
              </DropdownMenu.SubContent>
            </DropdownMenu.Sub>
          );
        })}

        <DropdownMenu.Separator style={{ margin: '4px 0', borderTop: '1px solid var(--gray-7)' }} />

        {/* Anthropic Models */}
        <DropdownMenu.Label>Anthropic</DropdownMenu.Label>
        {anthropicGroups.map((group) => {
          const hasSelectedModel = group.models.includes(selected?.name || '');
          return (
            <DropdownMenu.Sub key={group.name}>
              <DropdownMenu.SubTrigger
                style={{
                  backgroundColor: hasSelectedModel ? "var(--accent-3)" : undefined,
                  fontWeight: hasSelectedModel ? "500" : undefined,
                }}
              >
                <Text size="2">{group.name}</Text>
              </DropdownMenu.SubTrigger>
              <DropdownMenu.SubContent>
                {group.models.map((modelName) => {
                  const item = { name: modelName, provider: "Anthropic" as const };
                  return (
                    <DropdownMenu.Item
                      key={modelName}
                      onSelect={() => handlePick(item)}
                      style={{
                        fontFamily: mono,
                        backgroundColor: selected?.name === modelName ? "var(--accent-3)" : undefined,
                      }}
                    >
                      <Text size="2">{modelName}</Text>
                      {isReasoningModel(modelName, ollamaCapabilities) && (
                        <Brain size={14} style={{ marginLeft: 'auto', color: 'var(--blue-9)' }} />
                      )}
                    </DropdownMenu.Item>
                  );
                })}
              </DropdownMenu.SubContent>
            </DropdownMenu.Sub>
          );
        })}

        <DropdownMenu.Separator style={{ margin: '4px 0', borderTop: '1px solid var(--gray-7)' }} />

        {/* Ollama Models */}
        <DropdownMenu.Label>Ollama {isLoading && "(Loading...)"}</DropdownMenu.Label>
        {ollamaGroups.map((group) => {
          const hasSelectedModel = group.models.includes(selected?.name || '');
          return (
            <DropdownMenu.Sub key={group.name}>
              <DropdownMenu.SubTrigger
                style={{
                  backgroundColor: hasSelectedModel ? "var(--accent-3)" : undefined,
                  fontWeight: hasSelectedModel ? "500" : undefined,
                }}
              >
                <Text size="2">{group.name}</Text>
              </DropdownMenu.SubTrigger>
            <DropdownMenu.SubContent>
              {group.models.map((modelName) => {
                const item = { name: modelName, provider: "Ollama" as const };
                const isAvailable = knownOllamaSet.has(modelName);
                const capability = suggestedOllamaToolModels.find(m => m.model === modelName)?.capability;
                return (
                  <DropdownMenu.Item
                    key={modelName}
                    onSelect={() => {
                      if (isAvailable) {
                        handlePick(item);
                      } else {
                        pullModel(modelName);
                      }
                    }}
                    style={{
                      fontFamily: mono,
                      backgroundColor: selected?.name === modelName ? "var(--accent-3)" : undefined,
                    }}
                  >
                                          <Text size="2">{modelName}</Text>
                      {isReasoningModel(modelName, ollamaCapabilities) && (
                        <Brain size={14} style={{ marginLeft: 6, color: 'var(--blue-9)' }} />
                      )}
                    {!isAvailable && <Text size="1" color="gray"> (Pull)</Text>}
                    {capability === 'tool-use-optimized' && (
                      <Badge size="1" variant="soft" color="green" style={{ marginLeft: 6 }}>Tool-optimized</Badge>
                    )}
                    {capability === 'good-when-prompted' && (
                      <Badge size="1" variant="soft" color="yellow" style={{ marginLeft: 6 }}>Tool-friendly</Badge>
                    )}
                  </DropdownMenu.Item>
                );
              })}
            </DropdownMenu.SubContent>
          </DropdownMenu.Sub>
        );
        })}

        <DropdownMenu.Separator style={{ margin: '4px 0', borderTop: '1px solid var(--gray-7)' }} />

        {/* Direct Model Input */}
        <DropdownMenu.Sub>
          <DropdownMenu.SubTrigger>
            <Text size="2">Other</Text>
          </DropdownMenu.SubTrigger>
          <DropdownMenu.SubContent>
            <DropdownMenu.Item
              onSelect={() => {
                const modelName = prompt("Enter model name:");
                if (modelName) {
                  const item = ollama.find((m) => m.name === modelName) || openai.find((m) => m.name === modelName) || anthropic.find((m) => m.name === modelName);
                  if (item) handlePick(item);
                }
              }}
            >
              <Text size="2">Manual Entry</Text>
            </DropdownMenu.Item>
          </DropdownMenu.SubContent>
        </DropdownMenu.Sub>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
};
