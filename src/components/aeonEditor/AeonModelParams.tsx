import { Box, Flex, Text, TextField, Slider, Button } from '@radix-ui/themes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateAeon, applySmartDefaultsToAeon } from '../../store/aeonsSlice';
import { isOpenAIModel, isOllamaModel } from '../../lib/ramda-utils';
import SectionCard from '../devmenu/SectionCard';

export const AeonModelParams = ({ aeonId }: { aeonId: string }) => {
  const dispatch = useAppDispatch();
  const aeon = useAppSelector((s) => s.aeons.aeons[aeonId]);
  // Note: ollamaCapabilities available for future reasoning model detection
  if (!aeon) return null;
  
  // Add null checks and fallback values
  const modelParams = aeon.profile?.modelParams;
  if (!modelParams) return null;
  
  const { 
    temperature = 0.7, 
    maxTokens = 2048, 
    topP = 0.9, 
    topK = 40,
    frequencyPenalty = 0.0,
    presencePenalty = 0.0,
    // Ollama parameters
    numCtx = 2048,
    repeatLastN = 64,
    repeatPenalty = 1.1,
    seed = 0,
    mirostat = 0,
    mirostatEta = 0.1,
    mirostatTau = 5.0,
    tfsZ = 1.0,
    minP = 0.0
  } = modelParams;
  
  // Check if provider-specific parameters should be enabled:
  // - Currently selected model matches provider, OR
  // - Provider model is in the suggested models
  const isOpenAISelected = isOpenAIModel(aeon.model);
  const hasOpenAISuggested = aeon.suggestedModels?.some(suggested => isOpenAIModel(suggested.modelName));
  const enableOpenAIParams = isOpenAISelected || hasOpenAISuggested;
  
  const isOllamaSelected = isOllamaModel(aeon.model);
  const hasOllamaSuggested = aeon.suggestedModels?.some(suggested => isOllamaModel(suggested.modelName));
  const enableOllamaParams = isOllamaSelected || hasOllamaSuggested;
  
  return (
    <SectionCard title="Model Parameters">
      <Flex gap="4" wrap="wrap" p="4">
        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <Flex align="center" justify="between" gap="3">
            <Text size="2" style={{ width: 140 }}>Max Tokens</Text>
            <TextField.Root 
              type="number" 
              size="1" 
              value={maxTokens?.toString() || '2048'} 
              onChange={(e) => {
                const parsed = parseInt(e.target.value, 10);
                const clamped = Number.isFinite(parsed) ? Math.max(1, Math.min(10_000_000, parsed)) : 2048;
                dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { maxTokens: clamped } as any } as any } }));
              }}
              style={{ width: 120 }} 
              min="1"
              max="10000000"
            />
          </Flex>
        </Box>

        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <Flex direction="column" gap="2">
            <Flex align="center" justify="between" gap="3">
              <Text size="2" style={{ width: 140 }}>Temperature</Text>
              <Text size="2" style={{ width: 96, textAlign: 'center' }}>{temperature || 0.7}</Text>
            </Flex>
            <Slider
              value={[temperature || 0.7]}
              onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { temperature: value } as any } as any } }))}
              min={0}
              max={2}
              step={0.1}
              style={{ width: '100%' }}
            />
          </Flex>
        </Box>

        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <Flex direction="column" gap="2">
            <Flex align="center" justify="between" gap="3">
              <Text size="2" style={{ width: 140 }}>Top P</Text>
              <Text size="2" style={{ width: 96, textAlign: 'center' }}>{topP || 0.9}</Text>
            </Flex>
            <Slider
              value={[topP || 0.9]}
              onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { topP: value } as any } as any } }))}
              min={0}
              max={1}
              step={0.05}
              style={{ width: '100%' }}
            />
          </Flex>
        </Box>

        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <Flex direction="column" gap="2">
            <Flex align="center" justify="between" gap="3">
              <Text size="2" style={{ width: 140 }}>Top K</Text>
              <Text size="2" style={{ width: 96, textAlign: 'center' }}>{topK || 40}</Text>
            </Flex>
            <Slider
              value={[topK || 40]}
              onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { topK: value } as any } as any } }))}
              min={1}
              max={100}
              step={1}
              style={{ width: '100%' }}
            />
          </Flex>
        </Box>

        {/* OpenAI-specific parameters */}
        <Box style={{ 
          flex: '1 1 100%', 
          minWidth: 300,
          padding: '16px',
          backgroundColor: enableOpenAIParams ? 'var(--blue-2)' : 'var(--gray-2)',
          borderRadius: 'var(--radius-2)',
          border: `1px solid ${enableOpenAIParams ? 'var(--blue-6)' : 'var(--gray-5)'}`,
          opacity: enableOpenAIParams ? 1 : 0.6,
        }}>
          <Text size="2" weight="medium" color={enableOpenAIParams ? 'blue' : 'gray'} style={{ marginBottom: '16px', display: 'block' }}>
            OpenAI Parameters
          </Text>
          
          <Flex gap="4" wrap="wrap">
            <Box style={{ flex: '1 1 48%', minWidth: 250 }}>
              <Flex direction="column" gap="2">
                <Flex align="center" justify="between" gap="3">
                  <Text size="2" style={{ width: 140 }}>Frequency Penalty</Text>
                  <Text size="2" style={{ width: 96, textAlign: 'center' }}>{frequencyPenalty}</Text>
                </Flex>
                <Slider
                  value={[frequencyPenalty]}
                  onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { frequencyPenalty: parseFloat(value.toFixed(1)) } as any } as any } }))}
                  min={-2}
                  max={2}
                  step={0.1}
                  disabled={!enableOpenAIParams}
                  style={{ width: '100%' }}
                />
                <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                  Reduces repetitive words (-2 to 2, 0 = neutral)
                </Text>
              </Flex>
            </Box>

            <Box style={{ flex: '1 1 48%', minWidth: 250 }}>
              <Flex direction="column" gap="2">
                <Flex align="center" justify="between" gap="3">
                  <Text size="2" style={{ width: 140 }}>Presence Penalty</Text>
                  <Text size="2" style={{ width: 96, textAlign: 'center' }}>{presencePenalty}</Text>
                </Flex>
                <Slider
                  value={[presencePenalty]}
                  onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { presencePenalty: parseFloat(value.toFixed(1)) } as any } as any } }))}
                  min={-2}
                  max={2}
                  step={0.1}
                  disabled={!enableOpenAIParams}
                  style={{ width: '100%' }}
                />
                <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                  Encourages new topics (-2 to 2, 0 = neutral)
                </Text>
              </Flex>
            </Box>
          </Flex>
          
          {!enableOpenAIParams && (
            <Text size="1" color="gray" style={{ textAlign: 'center', marginTop: '12px', display: 'block' }}>
              Available when OpenAI model is selected or suggested
            </Text>
          )}
        </Box>

        {/* Ollama-specific parameters */}
        <Box style={{ 
          flex: '1 1 100%', 
          minWidth: 300,
          padding: '16px',
          backgroundColor: enableOllamaParams ? 'var(--green-2)' : 'var(--gray-2)',
          borderRadius: 'var(--radius-2)',
          border: `1px solid ${enableOllamaParams ? 'var(--green-6)' : 'var(--gray-5)'}`,
          opacity: enableOllamaParams ? 1 : 0.6,
        }}>
          <Text size="2" weight="medium" color={enableOllamaParams ? 'green' : 'gray'} style={{ marginBottom: '16px', display: 'block' }}>
            Ollama Parameters
          </Text>
          
          <Flex gap="4" wrap="wrap">
            {/* First row: Context and Repetition */}
            <Box style={{ flex: '1 1 48%', minWidth: 250 }}>
              <Flex align="center" justify="between" gap="3">
                <Text size="2" style={{ width: 140 }}>Context Length</Text>
                <TextField.Root 
                  type="number" 
                  size="1" 
                  value={numCtx?.toString() || '2048'} 
                  onChange={(e) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { numCtx: parseInt(e.target.value) || 2048 } as any } as any } }))}
                  style={{ 
                    width: 120,
                    borderColor: numCtx && maxTokens && numCtx < maxTokens + 512 ? 'var(--red-7)' : undefined
                  }} 
                  min="512"
                  max="32768"
                  disabled={!enableOllamaParams}
                />
              </Flex>
              <Text size="1" color={numCtx && maxTokens && numCtx < maxTokens + 512 ? 'red' : 'gray'} style={{ textAlign: 'center', marginTop: '4px' }}>
                {numCtx && maxTokens && numCtx < maxTokens + 512 
                  ? `⚠️ Should be ≥ ${maxTokens + 512} (max tokens + buffer)`
                  : 'Context window size (512-32768)'
                }
              </Text>
            </Box>

            <Box style={{ flex: '1 1 48%', minWidth: 250 }}>
              <Flex direction="column" gap="2">
                <Flex align="center" justify="between" gap="3">
                  <Text size="2" style={{ width: 140 }}>Repeat Penalty</Text>
                  <Text size="2" style={{ width: 96, textAlign: 'center' }}>{repeatPenalty}</Text>
                </Flex>
                <Slider
                  value={[repeatPenalty]}
                  onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { repeatPenalty: parseFloat(value.toFixed(2)) } as any } as any } }))}
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  disabled={!enableOllamaParams}
                  style={{ width: '100%' }}
                />
                <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                  Penalty for repetitions (0.5 = allow, 2.0 = strict)
                </Text>
              </Flex>
            </Box>

            {/* Second row: Repeat window and Seed */}
            <Box style={{ flex: '1 1 48%', minWidth: 250 }}>
              <Flex align="center" justify="between" gap="3">
                <Text size="2" style={{ width: 140 }}>Repeat Window</Text>
                <TextField.Root 
                  type="number" 
                  size="1" 
                  value={repeatLastN?.toString() || '64'} 
                  onChange={(e) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { repeatLastN: parseInt(e.target.value) || 64 } as any } as any } }))}
                  style={{ width: 120 }} 
                  min="0"
                  max="512"
                  disabled={!enableOllamaParams}
                />
              </Flex>
              <Text size="1" color="gray" style={{ textAlign: 'center', marginTop: '4px' }}>
                Lookback window for repetition (0-512)
              </Text>
            </Box>

            <Box style={{ flex: '1 1 48%', minWidth: 250 }}>
              <Flex align="center" justify="between" gap="3">
                <Text size="2" style={{ width: 140 }}>Seed</Text>
                <TextField.Root 
                  type="number" 
                  size="1" 
                  value={seed?.toString() || '0'} 
                  onChange={(e) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { seed: parseInt(e.target.value) || 0 } as any } as any } }))}
                  style={{ width: 120 }} 
                  min="0"
                  disabled={!enableOllamaParams}
                />
              </Flex>
              <Text size="1" color="gray" style={{ textAlign: 'center', marginTop: '4px' }}>
                Random seed (0 = random, &gt;0 = reproducible)
              </Text>
            </Box>

            {/* Third row: Mirostat */}
            <Box style={{ flex: '1 1 48%', minWidth: 250 }}>
              <Flex direction="column" gap="2">
                <Flex align="center" justify="between" gap="3">
                  <Text size="2" style={{ width: 140 }}>Mirostat</Text>
                  <Text size="2" style={{ width: 96, textAlign: 'center' }}>{mirostat}</Text>
                </Flex>
                <Slider
                  value={[mirostat]}
                  onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { mirostat: Math.round(value) } as any } as any } }))}
                  min={0}
                  max={2}
                  step={1}
                  disabled={!enableOllamaParams}
                  style={{ width: '100%' }}
                />
                <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                  Sampling method (0 = disabled, 1/2 = Mirostat v1/v2)
                </Text>
              </Flex>
            </Box>

            <Box style={{ flex: '1 1 48%', minWidth: 250 }}>
              <Flex direction="column" gap="2">
                <Flex align="center" justify="between" gap="3">
                  <Text size="2" style={{ width: 140 }}>Min P</Text>
                  <Text size="2" style={{ width: 96, textAlign: 'center' }}>{minP}</Text>
                </Flex>
                <Slider
                  value={[minP]}
                  onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { minP: parseFloat(value.toFixed(3)) } as any } as any } }))}
                  min={0}
                  max={1}
                  step={0.01}
                  disabled={!enableOllamaParams}
                  style={{ width: '100%' }}
                />
                <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                  Minimum probability threshold (0 = off, 1 = strict)
                </Text>
              </Flex>
            </Box>

            {/* Fourth row: Advanced parameters */}
            <Box style={{ flex: '1 1 48%', minWidth: 250 }}>
              <Flex direction="column" gap="2">
                <Flex align="center" justify="between" gap="3">
                  <Text size="2" style={{ width: 140 }}>TFS Z</Text>
                  <Text size="2" style={{ width: 96, textAlign: 'center' }}>{tfsZ}</Text>
                </Flex>
                <Slider
                  value={[tfsZ]}
                  onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { tfsZ: parseFloat(value.toFixed(2)) } as any } as any } }))}
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  disabled={!enableOllamaParams}
                  style={{ width: '100%' }}
                />
                <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                  Tail-free sampling (1.0 = disabled)
                </Text>
              </Flex>
            </Box>

            {/* Conditional Mirostat parameters */}
            {mirostat > 0 && (
              <>
                <Box style={{ flex: '1 1 48%', minWidth: 250 }}>
                  <Flex direction="column" gap="2">
                    <Flex align="center" justify="between" gap="3">
                      <Text size="2" style={{ width: 140 }}>Mirostat Eta</Text>
                      <Text size="2" style={{ width: 96, textAlign: 'center' }}>{mirostatEta}</Text>
                    </Flex>
                    <Slider
                      value={[mirostatEta]}
                      onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { mirostatEta: parseFloat(value.toFixed(2)) } as any } as any } }))}
                      min={0.01}
                      max={1.0}
                      step={0.01}
                      disabled={!enableOllamaParams}
                      style={{ width: '100%' }}
                    />
                    <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                      Mirostat learning rate
                    </Text>
                  </Flex>
                </Box>

                <Box style={{ flex: '1 1 48%', minWidth: 250 }}>
                  <Flex direction="column" gap="2">
                    <Flex align="center" justify="between" gap="3">
                      <Text size="2" style={{ width: 140 }}>Mirostat Tau</Text>
                      <Text size="2" style={{ width: 96, textAlign: 'center' }}>{mirostatTau}</Text>
                    </Flex>
                    <Slider
                      value={[mirostatTau]}
                      onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { mirostatTau: parseFloat(value.toFixed(1)) } as any } as any } }))}
                      min={0.1}
                      max={10.0}
                      step={0.1}
                      disabled={!enableOllamaParams}
                      style={{ width: '100%' }}
                    />
                    <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                      Mirostat coherence/diversity balance
                    </Text>
                  </Flex>
                </Box>
              </>
            )}
          </Flex>
          
          {!enableOllamaParams && (
            <Text size="1" color="gray" style={{ textAlign: 'center', marginTop: '12px', display: 'block' }}>
              Available when Ollama model is selected or suggested
            </Text>
          )}
        </Box>
      </Flex>
      
      {/* Smart Defaults Button */}
      <Flex justify="center" mt="4">
        <Button 
          size="2" 
          variant="soft" 
          color="blue"
          onClick={() => dispatch(applySmartDefaultsToAeon({ aeonId }))}
          title="Apply intelligent defaults: Context=f(maxTokens), RepeatWindow=f(context), Penalties=f(temperature), etc."
        >
          🧠 Apply Smart Defaults
        </Button>
      </Flex>
    </SectionCard>
  );
};
