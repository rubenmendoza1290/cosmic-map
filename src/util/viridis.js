const STOPS = [
  [0.000, 0.267, 0.005, 0.329],
  [0.143, 0.282, 0.140, 0.458],
  [0.286, 0.254, 0.265, 0.529],
  [0.429, 0.207, 0.372, 0.553],
  [0.571, 0.164, 0.471, 0.558],
  [0.714, 0.128, 0.567, 0.551],
  [0.857, 0.135, 0.659, 0.518],
  [1.000, 0.993, 0.906, 0.144],
];

export function viridis(t) {
  const tc = Math.max(0, Math.min(1, t));
  for (let i = 0; i < STOPS.length - 1; i++) {
    if (tc >= STOPS[i][0] && tc <= STOPS[i + 1][0]) {
      const span = STOPS[i + 1][0] - STOPS[i][0];
      const f = span === 0 ? 0 : (tc - STOPS[i][0]) / span;
      return [
        STOPS[i][1] + f * (STOPS[i + 1][1] - STOPS[i][1]),
        STOPS[i][2] + f * (STOPS[i + 1][2] - STOPS[i][2]),
        STOPS[i][3] + f * (STOPS[i + 1][3] - STOPS[i][3]),
      ];
    }
  }
  return STOPS[STOPS.length - 1].slice(1);
}
