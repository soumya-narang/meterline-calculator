export function usd(n: number): string {
  const abs = Math.abs(n);
  const digits = abs >= 100 ? 0 : 2;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
}

export function pct(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export const TIER_LABEL: Record<1 | 2 | 3, string> = { 1: "Frontier", 2: "Strong", 3: "Efficient" };

export function makeId(): string {
  try {
    return crypto.randomUUID().slice(0, 8);
  } catch {
    return Math.random().toString(36).slice(2, 10);
  }
}
