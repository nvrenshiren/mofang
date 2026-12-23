const EXAMPLES_BY_PUZZLE: Record<string, { label: string; formula: string }[]> = {
  '3x3': [
    { label: 'Sexy', formula: "R U R' U'" },
    { label: 'Sledgehammer', formula: "R' F R F'" },
    { label: 'T-Perm', formula: "R U R' U' R' F R2 U' R' U' R U R' F'" },
    { label: '6-cycle', formula: "(R U R' U')6" },
  ],
  '2x2': [
    { label: 'Sune', formula: "R U R' U R U2 R'" },
    { label: 'Sexy x2', formula: "(R U R' U')2" },
  ],
  '4x4': [
    { label: 'Sexy', formula: "R U R' U'" },
    { label: 'Wide R', formula: 'Rw' },
    { label: '3R demo', formula: '3Rw U' },
  ],
}

export function examplesFor(id: string): { label: string; formula: string }[] {
  return EXAMPLES_BY_PUZZLE[id] ?? [{ label: 'Sexy', formula: "R U R' U'" }]
}
