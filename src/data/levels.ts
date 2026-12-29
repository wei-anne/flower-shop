export interface LevelDef {
  level: number;
  /** Cumulative maturity needed to reach this level. */
  threshold: number;
  title: string;
}

export const LEVELS: LevelDef[] = [
  { level: 1, threshold: 0, title: '見習花藝師' },
  { level: 2, threshold: 150, title: '見習花藝師' },
  { level: 3, threshold: 350, title: '見習花藝師' },
  { level: 4, threshold: 600, title: '初級花藝師' },
  { level: 5, threshold: 900, title: '初級花藝師' },
  { level: 6, threshold: 1250, title: '初級花藝師' },
  { level: 7, threshold: 1650, title: '熟練花藝師' },
  { level: 8, threshold: 2100, title: '熟練花藝師' },
  { level: 9, threshold: 2600, title: '熟練花藝師' },
  { level: 10, threshold: 3150, title: '資深花藝師' },
  { level: 11, threshold: 3750, title: '首席花藝師' },
];

export function levelForMaturity(maturity: number): LevelDef {
  let current = LEVELS[0];
  for (const l of LEVELS) if (maturity >= l.threshold) current = l;
  return current;
}
