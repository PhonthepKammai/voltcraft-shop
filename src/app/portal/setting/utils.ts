
export function formatTHB(amount: number): string {
  return `฿${Math.round(amount).toLocaleString()}`;
}

