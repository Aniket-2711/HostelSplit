export type Transfer = { from: string; to: string; paise: number };

// Balances are in integer paise: positive is owed money, negative owes.
// Fewest transfers = people minus the most zero-sum subgroups.
export function settle(balances: Record<string, number>): Transfer[] {
  const people = Object.entries(balances).filter(([, v]) => v !== 0);
  if (people.some(([, v]) => !Number.isSafeInteger(v)) ||
      people.reduce((s, [, v]) => s + v, 0) !== 0)
    throw new Error("Balances must be whole paise and sum to zero.");
  const n = people.length;
  if (n > 16) return pay(people); // greedy fallback, at most n - 1 transfers

  const sum = new Array<number>(1 << n).fill(0);
  const best = new Array<number>(1 << n).fill(0);
  for (let m = 1; m < 1 << n; m++) {
    const low = 31 - Math.clz32(m & -m);
    sum[m] = sum[m & (m - 1)] + people[low][1];
    for (let i = 0; i < n; i++)
      if (m & (1 << i)) best[m] = Math.max(best[m], best[m ^ (1 << i)]);
    if (sum[m] === 0) best[m]++;
  }

  // Walk back through the table, cutting out one zero-sum subgroup at a time
  const result: Transfer[] = [];
  let group: [string, number][] = [];
  for (let m = (1 << n) - 1; m; ) {
    const target = best[m] - (sum[m] === 0 ? 1 : 0);
    let i = 0;
    while (!(m & (1 << i)) || best[m ^ (1 << i)] !== target) i++;
    group.push(people[i]);
    m ^= 1 << i;
    if (sum[m] === 0) { result.push(...pay(group)); group = []; }
  }
  return result;
}

function pay(people: [string, number][]): Transfer[] {
  const owes = people.filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v }));
  const owed = people.filter(([, v]) => v > 0).map(([id, v]) => ({ id, v }));
  const out: Transfer[] = [];
  for (let i = 0, j = 0; i < owes.length && j < owed.length; ) {
    const paise = Math.min(owes[i].v, owed[j].v);
    out.push({ from: owes[i].id, to: owed[j].id, paise });
    if (!(owes[i].v -= paise)) i++;
    if (!(owed[j].v -= paise)) j++;
  }
  return out;
}
