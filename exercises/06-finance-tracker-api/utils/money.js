// Avoid floating point noise like 0.1 + 0.2 = 0.30000000000000004
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// "2025-05" -> [2025-05-01T00:00Z, 2025-06-01T00:00Z)  (UTC month range)
export const monthRange = (month) => {
  const [year, m] = month.split('-').map(Number);
  return { start: new Date(Date.UTC(year, m - 1, 1)), end: new Date(Date.UTC(year, m, 1)) };
};

export const currentMonth = () => new Date().toISOString().slice(0, 7);
