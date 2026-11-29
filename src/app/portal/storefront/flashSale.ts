// Flash Sale schedule. Pure functions (no I/O): the server calls them with the
// active products from MongoDB to decide prices and limits.

/** Daily rounds in Bangkok time (UTC+7): [start hour, end hour). */
export const FLASH_ROUNDS: Array<[number, number]> = [
  [0, 12],
  [12, 18],
  [18, 24],
];
export const FLASH_ITEMS_PER_ROUND = 4;
export const FLASH_PER_ORDER_LIMIT = 2;
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;

export interface FlashItem {
  productId: string;
  /** Flash price in baht. */
  flashPrice: number;
  /** Units available at the flash price in this round. */
  stockLimit: number;
}

export interface FlashRound {
  id: string; // e.g. "20261123-12"
  startsAt: string; // ISO
  endsAt: string; // ISO
  items: FlashItem[];
}

/** What the schedule needs to know about a product. */
export interface FlashCandidate {
  id: string;
  price: number;
  inStock: boolean;
  stock: number;
}

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function roundAt(dayStartUtcMs: number, ymd: string, start: number, end: number, products: FlashCandidate[]): FlashRound {
  const id = `${ymd}-${String(start).padStart(2, "0")}`;
  // Pick in-stock products deterministically, so every request in a round agrees.
  const candidates = products
    .filter((p) => p.inStock)
    .map((p) => ({ p, key: hash(`${id}:${p.id}`) }))
    .sort((a, b) => a.key - b.key)
    .slice(0, FLASH_ITEMS_PER_ROUND);
  return {
    id,
    startsAt: new Date(dayStartUtcMs + start * 3_600_000).toISOString(),
    endsAt: new Date(dayStartUtcMs + end * 3_600_000).toISOString(),
    items: candidates.map(({ p, key }) => ({
      productId: p.id,
      // 25–35% below the normal price, rounded to a price ending in 9 (e.g. ฿1,290 → ฿890).
      flashPrice: Math.max(9, Math.round((p.price * (0.65 + (key % 11) / 100)) / 10) * 10 - 1),
      stockLimit: Math.max(1, Math.min(p.price >= 15000 ? 5 : 10, p.stock)),
    })),
  };
}

/** The round running at `now`, and the one after it. */
export function getFlashRounds(now: Date, products: FlashCandidate[]): { current: FlashRound; next: FlashRound } {
  const local = new Date(now.getTime() + BANGKOK_OFFSET_MS);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  const d = local.getUTCDate();
  const hour = local.getUTCHours();
  const dayStartUtcMs = Date.UTC(y, m, d) - BANGKOK_OFFSET_MS;
  const ymd = `${y}${String(m + 1).padStart(2, "0")}${String(d).padStart(2, "0")}`;

  const index = FLASH_ROUNDS.findIndex(([start, end]) => hour >= start && hour < end);
  const [start, end] = FLASH_ROUNDS[index];
  const current = roundAt(dayStartUtcMs, ymd, start, end, products);

  let next: FlashRound;
  if (index + 1 < FLASH_ROUNDS.length) {
    const [ns, ne] = FLASH_ROUNDS[index + 1];
    next = roundAt(dayStartUtcMs, ymd, ns, ne, products);
  } else {
    const tomorrow = new Date(Date.UTC(y, m, d + 1));
    const tymd = `${tomorrow.getUTCFullYear()}${String(tomorrow.getUTCMonth() + 1).padStart(2, "0")}${String(tomorrow.getUTCDate()).padStart(2, "0")}`;
    const [ns, ne] = FLASH_ROUNDS[0];
    next = roundAt(dayStartUtcMs + 86_400_000, tymd, ns, ne, products);
  }
  return { current, next };
}

export function flashCounterKey(roundId: string, productId: string) {
  return `flash:${roundId}:${productId}`;
}
