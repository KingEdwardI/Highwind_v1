import { DropdownMenu, Button, Text, Box, Callout, Badge } from "@radix-ui/themes";
import { ChevronDown, Cpu, Brain } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateAeon } from '../../store/aeonsSlice';
import { requestOllamaModels, requestOpenAIModels, requestAnthropicModels, groupOllamaModels, groupOpenAIModels, groupAnthropicModels } from "../../store/modelsSlice";
import axios from "axios";
import { suggestedOllamaToolModels } from "../../tools/providerAdapters/ollama";
import { OLLAMA_BASE_URL } from "../../lib/config";
import { isEmptyArray, isReasoningModel } from "../../lib/ramda-utils";
import { bumpModelFrecency, getFrecentTop } from "../headerComponents/modelFrecency";

type ModelItem = { name: string; provider: "OpenAI" | "Anthropic" | "Ollama" };

const mono = 'Fira Code, SF Mono, Monaco, Cascadia Code, Roboto Mono, monospace';

export const AeonModelSelector = ({ aeonId }: { aeonId: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  const dispatch = useAppDispatch();
  const aeon = useAppSelector((s) => s.aeons.aeons[aeonId]);
  const { ollamaModels, openaiModels, anthropicModels, ollamaCapabilities, isLoading } = useAppSelector((s) => s.models);
  const ollamaError = useAppSelector((s) => s.models.error);
  
  if (!aeon) return null;

  useEffect(() => {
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

  const getModelProvider = useMemo(() => {
    const openaiModelNames = openaiCombined.map(m => m.name);
    const anthropicModelNames = anthropicCombined.map(m => m.name);
    return (modelName: string): "OpenAI" | "Anthropic" | "Ollama" => {
      if (openaiModelNames.includes(modelName)) return "OpenAI";
      if (anthropicModelNames.includes(modelName)) return "Anthropic";
      return "Ollama";
    };
  }, [openaiCombined, anthropicCombined]);

  const selectedModelItem = useMemo((): ModelItem => {
    const modelName = aeon.model;
    return {
      name: modelName,
      provider: getModelProvider(modelName)
    };
  }, [aeon.model, getModelProvider]);

  const [selected, setSelected] = useState<ModelItem>({ name: "llama2", provider: "Ollama" });

  useEffect(() => {
    setSelected(selectedModelItem);
  }, [selectedModelItem]);

  const handlePick = (item: ModelItem) => {
    setSelected(item);
    dispatch(updateAeon({ id: aeonId, changes: { model: item.name } }));
    // Use aeon-specific frecency context
    bumpModelFrecency(item.name, `aeon-${aeonId}`);
    setIsOpen(false);
  };

  const openai = openaiCombined;
  const anthropic = anthropicCombined;
  const ollama = ollamaGroups.flatMap(group => 
    group.models.map(name => ({ name, provider: "Ollama" as const }))
  );

  const knownOllamaSet = new Set(ollama.map(m => m.name));

  // Aeon-specific frecency top picks
  const frecentTopItems: ModelItem[] = useMemo(() => {
    const candidateNames = Array.from(new Set([
      ...openai.map(m => m.name),
      ...anthropic.map(m => m.name),
      ...ollama.map(m => m.name),
    ]));
    // First try aeon-specific frecency
    const aeonTop = getFrecentTop(candidateNames, 4, `aeon-${aeonId}`);
    if (aeonTop.length > 0) {
      return aeonTop.map((name) => ({ name, provider: getModelProvider(name) }));
    }
    // Fall back to suggested models from the aeon if no frecency data
    const suggested = (aeon.suggestedModels || []).slice(0, 4);
    return suggested.map((model) => ({ name: model.modelName, provider: getModelProvider(model.modelName) }));
  }, [openai, anthropic, ollama, getModelProvider, aeonId, aeon.suggestedModels, isOpen]);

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
        <Button variant="outline" size="2" style={{ fontFamily: mono }}>
          <Cpu size={18} />
          <Text size="2">
            {selected?.name || "Select Model"}
          </Text>
          <ChevronDown size={16} />
        </Button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Content align="start" side="bottom" style={{ minWidth: 220 }}>
        {/* Aeon-specific Frecency or Suggested Models */}
        {frecentTopItems.length > 0 && (
          <>
            <DropdownMenu.Label>
              {getFrecentTop([], 1, `aeon-${aeonId}`).length > 0 ? 'Frecent for this Aeon' : 'Suggested Models'}
            </DropdownMenu.Label>
            {frecentTopItems.map((item) => (
              <DropdownMenu.Item
                key={`aeon-frecent-${item.name}`}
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
        
        {ollamaError && (
          <Box p="2">
            <Callout.Root color="red" size="1">
              <Callout.Text>Error: {ollamaError}</Callout.Text>
            </Callout.Root>
          </Box>
        )}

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
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
};
