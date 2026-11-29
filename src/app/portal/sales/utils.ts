
export function formatTHB(amount: number): string {
  return `฿${Math.round(amount).toLocaleString()}`;
}


export function calculateDiscountPercent(selling: number, original: number): number {
  if (!original || original <= selling) return 0;
  return Math.round(((original - selling) / original) * 100);
}
