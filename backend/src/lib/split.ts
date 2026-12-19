export type SplitType = "equal" | "exact" | "percentage";
// Returns each member's share in paise. values: rupees (exact) or percent.
export function split(total: number, type: SplitType, ids: string[], values: Record<string, number> = {}) {
  if (!Number.isSafeInteger(total) || total <= 0) throw new Error("Enter an amount above zero.");
  if (!ids.length || new Set(ids).size !== ids.length) throw new Error("Select participants.");
  if (type !== "equal" && ids.some((i) => !(Number.isFinite(values[i]) && values[i] >= 0)))
    throw new Error("Enter a value for every participant.");
  if (type === "exact") {
    const out = ids.map((i) => Math.round(values[i] * 100));
    if (out.reduce((a, b) => a + b, 0) !== total) throw new Error("Amounts must add up to the total.");
    return Object.fromEntries(ids.map((id, i) => [id, out[i]]));
  }
  if (type !== "equal" && type !== "percentage") throw new Error("Unknown split type.");
  const weights = ids.map((i) => (type === "equal" ? 1 : Math.round(values[i] * 100)));
  const sum = weights.reduce((a, b) => a + b, 0);
  if (type === "percentage" && sum !== 10000) throw new Error("Percentages must total 100.");
  const out = weights.map((w) => Math.floor((total * w) / sum));
  let left = total - out.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i++) if (weights[i]) { out[i]++; left--; }
  return Object.fromEntries(ids.map((id, i) => [id, out[i]]));
}
