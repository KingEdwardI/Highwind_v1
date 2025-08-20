const STORAGE_KEY = 'highwind-model-frecency-v2';

type Scores = Record<string, number>;
type ContextScores = Record<string, Scores>;

const readScores = (): ContextScores => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as ContextScores;
    }
    return {};
  } catch {
    return {};
  }
};

const writeScores = (scores: ContextScores): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // ignore persistence errors
  }
};

// Context-aware frecency - each context (main dropdown, aeon, etc.) has its own scoring
export const bumpModelFrecency = (modelName: string, context: string = 'global'): void => {
  const allScores = readScores();
  const contextScores = allScores[context] || {};
  
  // Gentle global decay to avoid runaway winners
  for (const key of Object.keys(contextScores)) {
    contextScores[key] = Math.max(0, contextScores[key] * 0.98);
  }
  contextScores[modelName] = (contextScores[modelName] || 0) + 1;
  
  allScores[context] = contextScores;
  writeScores(allScores);
};

export const getFrecentTop = (candidates: string[], limit: number, context: string = 'global'): string[] => {
  const allScores = readScores();
  const contextScores = allScores[context] || {};
  
  const withScores: Array<[string, number]> = candidates
    .map((name) => [name, contextScores[name] || 0] as [string, number])
    .filter(([, score]) => score > 0);
  withScores.sort((a, b) => b[1] - a[1]);
  return withScores.slice(0, limit).map(([name]) => name);
};

// Legacy support - these maintain the old global behavior
export const bumpModelFrecencyGlobal = (modelName: string): void => {
  bumpModelFrecency(modelName, 'global');
};

export const getFrecentTopGlobal = (candidates: string[], limit: number): string[] => {
  return getFrecentTop(candidates, limit, 'global');
};


