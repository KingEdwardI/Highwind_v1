const STORAGE_KEY = 'highwind-model-frecency';

type Scores = Record<string, number>;

const readScores = (): Scores => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.scores && typeof parsed.scores === 'object') {
      return parsed.scores as Scores;
    }
    return {};
  } catch {
    return {};
  }
};

const writeScores = (scores: Scores): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ scores }));
  } catch {
    // ignore persistence errors
  }
};

export const bumpModelFrecency = (modelName: string): void => {
  const scores = readScores();
  // Gentle global decay to avoid runaway winners
  for (const key of Object.keys(scores)) {
    scores[key] = Math.max(0, scores[key] * 0.98);
  }
  scores[modelName] = (scores[modelName] || 0) + 1;
  writeScores(scores);
};

export const getFrecentTop = (candidates: string[], limit: number): string[] => {
  const scores = readScores();
  const withScores: Array<[string, number]> = candidates
    .map((name) => [name, scores[name] || 0] as [string, number])
    .filter(([, score]) => score > 0);
  withScores.sort((a, b) => b[1] - a[1]);
  return withScores.slice(0, limit).map(([name]) => name);
};


