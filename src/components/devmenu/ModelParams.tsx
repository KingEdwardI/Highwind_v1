import { Box, Text, Flex, Button, Slider, TextField } from '@radix-ui/themes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateModelParams, resetModelParams, applySmartDefaults } from '../../store/devSlice';
import { isOpenAIModel, isOllamaModel } from '../../lib/ramda-utils';
import SectionCard from './SectionCard';

interface ModelParamsProps {
  conversationId: string;
}

export const ModelParams = ({ conversationId }: ModelParamsProps) => {
  const dispatch = useAppDispatch();
  const devState = useAppSelector(state => state.dev);
  const chatState = useAppSelector(state => state.chat);
  // Note: ollamaCapabilities available for future reasoning model detection
  
  const profile = devState.profiles[conversationId] || devState.globalDefaults;
  // Merge with global defaults to ensure all fields are defined (handles older persisted profiles)
  const mergedParams = {
    ...devState.globalDefaults.modelParams,
    ...(profile.modelParams || {}),
  };
  const { 
    temperature, 
    maxTokens, 
    topP, 
    topK, 
    frequencyPenalty, 
    presencePenalty,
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
  } = mergedParams;
  
  // Check if provider-specific parameters should be enabled
  const isOpenAISelected = isOpenAIModel(chatState.selectedModel);
  const isOllamaSelected = isOllamaModel(chatState.selectedModel);

  const handleMaxTokensChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { maxTokens: value } }));
  };

  const handleTemperatureChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { temperature: value } }));
  };

  const handleTopPChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { topP: value } }));
  };

  const handleTopKChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { topK: value } }));
  };

  const handleFrequencyPenaltyChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { frequencyPenalty: value } }));
  };

  const handlePresencePenaltyChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { presencePenalty: value } }));
  };

  // Ollama parameter handlers
  const handleNumCtxChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { numCtx: value } }));
  };

  const handleRepeatLastNChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { repeatLastN: value } }));
  };

  const handleRepeatPenaltyChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { repeatPenalty: value } }));
  };

  const handleSeedChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { seed: value } }));
  };

  const handleMirostatChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { mirostat: value } }));
  };

  const handleMirostatEtaChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { mirostatEta: value } }));
  };

  const handleMirostatTauChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { mirostatTau: value } }));
  };

  const handleTfsZChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { tfsZ: value } }));
  };

  const handleMinPChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { minP: value } }));
  };

  return (
    <SectionCard title="Model Parameters">
      <Flex direction="column" gap="3">
        <Flex align="center" justify="between" gap="3">
          <Text size="2" style={{ width: 140 }}>Max Tokens</Text>
          <TextField.Root
            type="number"
            size="1"
            value={String(maxTokens)}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              const clamped = Number.isFinite(parsed)
                ? Math.max(1, Math.min(10_000_000, parsed))
                : devState.globalDefaults.modelParams.maxTokens;
              handleMaxTokensChange(clamped);
            }}
            style={{ width: 96 }}
            min="1"
            max="10000000"
          />
        </Flex>
        
        <Flex direction="column" gap="2">
          <Flex align="center" justify="between" gap="3">
            <Text size="2" style={{ width: 140 }}>Temperature</Text>
            <Text size="2" style={{ width: 96, textAlign: 'center' }}>{temperature}</Text>
          </Flex>
          <Slider
            value={[temperature]}
            onValueChange={([v]) => handleTemperatureChange(parseFloat(v.toFixed(1)))}
            min={0}
            max={2}
            step={0.1}
          />
          <Text size="1" color="gray" style={{ textAlign: 'center' }}>
            Creativity level (0 = focused, 2 = creative)
          </Text>
        </Flex>

        <Flex direction="column" gap="2">
          <Flex align="center" justify="between" gap="3">
            <Text size="2" style={{ width: 140 }}>Top P</Text>
            <Text size="2" style={{ width: 96, textAlign: 'center' }}>{topP}</Text>
          </Flex>
          <Slider
            value={[topP]}
            onValueChange={([v]) => handleTopPChange(parseFloat(v.toFixed(2)))}
            min={0}
            max={1}
            step={0.05}
          />
          <Text size="1" color="gray" style={{ textAlign: 'center' }}>
            Nucleus sampling (0 = deterministic, 1 = diverse)
          </Text>
        </Flex>

        <Flex direction="column" gap="2">
          <Flex align="center" justify="between" gap="3">
            <Text size="2" style={{ width: 140 }}>Top K</Text>
            <Text size="2" style={{ width: 96, textAlign: 'center' }}>{topK}</Text>
          </Flex>
          <Slider
            value={[topK]}
            onValueChange={([v]) => handleTopKChange(Math.round(v))}
            min={1}
            max={100}
            step={1}
          />
          <Text size="1" color="gray" style={{ textAlign: 'center' }}>
            Top-k sampling (1 = greedy, 100 = diverse)
          </Text>
        </Flex>

        {/* OpenAI-specific parameters */}
        <Box style={{
          padding: '12px',
          backgroundColor: isOpenAISelected ? 'var(--blue-2)' : 'var(--gray-2)',
          borderRadius: 'var(--radius-2)',
          border: `1px solid ${isOpenAISelected ? 'var(--blue-6)' : 'var(--gray-5)'}`,
          opacity: isOpenAISelected ? 1 : 0.6,
        }}>
          <Text size="2" weight="medium" color={isOpenAISelected ? 'blue' : 'gray'} style={{ marginBottom: '12px', display: 'block' }}>
            OpenAI Parameters
          </Text>
          
          <Flex direction="column" gap="3">
            <Flex direction="column" gap="2">
              <Flex align="center" justify="between" gap="3">
                <Text size="2" style={{ width: 140 }}>Frequency Penalty</Text>
                <Text size="2" style={{ width: 96, textAlign: 'center' }}>{frequencyPenalty}</Text>
              </Flex>
              <Slider
                value={[frequencyPenalty]}
                onValueChange={([v]) => handleFrequencyPenaltyChange(parseFloat(v.toFixed(1)))}
                min={-2}
                max={2}
                step={0.1}
                disabled={!isOpenAISelected}
              />
              <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                Reduces repetitive words (-2 to 2, 0 = neutral)
              </Text>
            </Flex>

            <Flex direction="column" gap="2">
              <Flex align="center" justify="between" gap="3">
                <Text size="2" style={{ width: 140 }}>Presence Penalty</Text>
                <Text size="2" style={{ width: 96, textAlign: 'center' }}>{presencePenalty}</Text>
              </Flex>
              <Slider
                value={[presencePenalty]}
                onValueChange={([v]) => handlePresencePenaltyChange(parseFloat(v.toFixed(1)))}
                min={-2}
                max={2}
                step={0.1}
                disabled={!isOpenAISelected}
              />
              <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                Encourages new topics (-2 to 2, 0 = neutral)
              </Text>
            </Flex>
          </Flex>
          
          {!isOpenAISelected && (
            <Text size="1" color="gray" style={{ textAlign: 'center', marginTop: '8px', display: 'block' }}>
              Available when OpenAI model is selected
            </Text>
          )}
        </Box>

        {/* Ollama-specific parameters */}
        <Box style={{
          padding: '12px',
          backgroundColor: isOllamaSelected ? 'var(--green-2)' : 'var(--gray-2)',
          borderRadius: 'var(--radius-2)',
          border: `1px solid ${isOllamaSelected ? 'var(--green-6)' : 'var(--gray-5)'}`,
          opacity: isOllamaSelected ? 1 : 0.6,
        }}>
          <Text size="2" weight="medium" color={isOllamaSelected ? 'green' : 'gray'} style={{ marginBottom: '12px', display: 'block' }}>
            Ollama Parameters
          </Text>
          
          <Flex direction="column" gap="3">
            <Flex align="center" justify="between" gap="3">
              <Text size="2" style={{ width: 140 }}>Context Length</Text>
              <TextField.Root
                type="number"
                size="1"
                value={String(numCtx)}
                onChange={(e) => {
                  const parsed = parseInt(e.target.value, 10);
                  const clamped = Number.isFinite(parsed)
                    ? Math.max(512, Math.min(32768, parsed))
                    : devState.globalDefaults.modelParams.numCtx || 2048;
                  handleNumCtxChange(clamped);
                }}
                style={{ 
                  width: 96,
                  borderColor: numCtx && maxTokens && numCtx < maxTokens + 512 ? 'var(--red-7)' : undefined
                }}
                min="512"
                max="32768"
                disabled={!isOllamaSelected}
              />
            </Flex>
            <Text size="1" color={numCtx && maxTokens && numCtx < maxTokens + 512 ? 'red' : 'gray'} style={{ textAlign: 'center' }}>
              {numCtx && maxTokens && numCtx < maxTokens + 512 
                ? `⚠️ Should be ≥ ${maxTokens + 512} (max tokens + buffer)`
                : 'Context window size (512-32768)'
              }
            </Text>
            
            <Flex direction="column" gap="2">
              <Flex align="center" justify="between" gap="3">
                <Text size="2" style={{ width: 140 }}>Repeat Penalty</Text>
                <Text size="2" style={{ width: 96, textAlign: 'center' }}>{repeatPenalty}</Text>
              </Flex>
              <Slider
                value={[repeatPenalty]}
                onValueChange={([v]) => handleRepeatPenaltyChange(parseFloat(v.toFixed(2)))}
                min={0.5}
                max={2.0}
                step={0.1}
                disabled={!isOllamaSelected}
              />
              <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                Penalty for repetitions (0.5 = allow, 2.0 = strict)
              </Text>
            </Flex>

            <Flex align="center" justify="between" gap="3">
              <Text size="2" style={{ width: 140 }}>Repeat Window</Text>
              <TextField.Root
                type="number"
                size="1"
                value={String(repeatLastN)}
                onChange={(e) => {
                  const parsed = parseInt(e.target.value, 10);
                  const clamped = Number.isFinite(parsed)
                    ? Math.max(0, Math.min(512, parsed))
                    : devState.globalDefaults.modelParams.repeatLastN || 64;
                  handleRepeatLastNChange(clamped);
                }}
                style={{ width: 96 }}
                min="0"
                max="512"
                disabled={!isOllamaSelected}
              />
            </Flex>
            <Text size="1" color="gray" style={{ textAlign: 'center' }}>
              Lookback window for repetition (0-512)
            </Text>

            <Flex align="center" justify="between" gap="3">
              <Text size="2" style={{ width: 140 }}>Seed</Text>
              <TextField.Root
                type="number"
                size="1"
                value={String(seed)}
                onChange={(e) => {
                  const parsed = parseInt(e.target.value, 10);
                  const clamped = Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
                  handleSeedChange(clamped);
                }}
                style={{ width: 96 }}
                min="0"
                disabled={!isOllamaSelected}
              />
            </Flex>
            <Text size="1" color="gray" style={{ textAlign: 'center' }}>
              Random seed (0 = random, &gt;0 = reproducible)
            </Text>

            <Flex direction="column" gap="2">
              <Flex align="center" justify="between" gap="3">
                <Text size="2" style={{ width: 140 }}>Mirostat</Text>
                <Text size="2" style={{ width: 96, textAlign: 'center' }}>{mirostat}</Text>
              </Flex>
              <Slider
                value={[mirostat]}
                onValueChange={([v]) => handleMirostatChange(Math.round(v))}
                min={0}
                max={2}
                step={1}
                disabled={!isOllamaSelected}
              />
              <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                Sampling method (0 = disabled, 1/2 = Mirostat v1/v2)
              </Text>
            </Flex>

            <Flex direction="column" gap="2">
              <Flex align="center" justify="between" gap="3">
                <Text size="2" style={{ width: 140 }}>Min P</Text>
                <Text size="2" style={{ width: 96, textAlign: 'center' }}>{minP}</Text>
              </Flex>
              <Slider
                value={[minP]}
                onValueChange={([v]) => handleMinPChange(parseFloat(v.toFixed(3)))}
                min={0}
                max={1}
                step={0.01}
                disabled={!isOllamaSelected}
              />
              <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                Minimum probability threshold (0 = off, 1 = strict)
              </Text>
            </Flex>

            <Flex direction="column" gap="2">
              <Flex align="center" justify="between" gap="3">
                <Text size="2" style={{ width: 140 }}>TFS Z</Text>
                <Text size="2" style={{ width: 96, textAlign: 'center' }}>{tfsZ}</Text>
              </Flex>
              <Slider
                value={[tfsZ]}
                onValueChange={([v]) => handleTfsZChange(parseFloat(v.toFixed(2)))}
                min={0.5}
                max={2.0}
                step={0.1}
                disabled={!isOllamaSelected}
              />
              <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                Tail-free sampling (1.0 = disabled)
              </Text>
            </Flex>

            {/* Conditional Mirostat parameters */}
            {mirostat > 0 && (
              <>
                <Flex direction="column" gap="2">
                  <Flex align="center" justify="between" gap="3">
                    <Text size="2" style={{ width: 140 }}>Mirostat Eta</Text>
                    <Text size="2" style={{ width: 96, textAlign: 'center' }}>{mirostatEta}</Text>
                  </Flex>
                  <Slider
                    value={[mirostatEta]}
                    onValueChange={([v]) => handleMirostatEtaChange(parseFloat(v.toFixed(2)))}
                    min={0.01}
                    max={1.0}
                    step={0.01}
                    disabled={!isOllamaSelected}
                  />
                  <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                    Mirostat learning rate
                  </Text>
                </Flex>

                <Flex direction="column" gap="2">
                  <Flex align="center" justify="between" gap="3">
                    <Text size="2" style={{ width: 140 }}>Mirostat Tau</Text>
                    <Text size="2" style={{ width: 96, textAlign: 'center' }}>{mirostatTau}</Text>
                  </Flex>
                  <Slider
                    value={[mirostatTau]}
                    onValueChange={([v]) => handleMirostatTauChange(parseFloat(v.toFixed(1)))}
                    min={0.1}
                    max={10.0}
                    step={0.1}
                    disabled={!isOllamaSelected}
                  />
                  <Text size="1" color="gray" style={{ textAlign: 'center' }}>
                    Mirostat coherence/diversity balance
                  </Text>
                </Flex>
              </>
            )}
          </Flex>
          
          {!isOllamaSelected && (
            <Text size="1" color="gray" style={{ textAlign: 'center', marginTop: '8px', display: 'block' }}>
              Available when Ollama model is selected
            </Text>
          )}
        </Box>

        <Box style={{ 
          padding: '8px', 
          backgroundColor: 'var(--gray-3)', 
          borderRadius: 'var(--radius-1)',
          border: '1px solid var(--gray-6)',
          marginTop: '8px'
        }}>
          <Text size="1" color="gray" style={{ textAlign: 'center' }}>
            These settings apply to the current conversation only.
          </Text>
        </Box>

        <Flex justify="end" gap="2" mt="2">
          <Button 
            size="1" 
            variant="soft" 
            color="blue"
            onClick={() => dispatch(applySmartDefaults({ conversationId }))}
            title="Apply intelligent defaults based on current temperature, max tokens, and top-p settings"
          >
            🧠 Smart Defaults
          </Button>
          <Button size="1" variant="soft" onClick={() => dispatch(resetModelParams(conversationId))}>
            Reset
          </Button>
        </Flex>
      </Flex>
    </SectionCard>
  );
};

export default ModelParams;
