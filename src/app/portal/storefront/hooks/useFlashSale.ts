import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { FLASH_PER_ORDER_LIMIT, type FlashItem, type FlashRound } from "../flashSale";
import type { ApplianceProduct } from "../types";

export type FlashItemState = FlashItem & { sold: number };
export interface FlashSaleState {
  current: Omit<FlashRound, "items"> & { items: FlashItemState[] };
  next: FlashRound;
  /** serverTime - browser time, so countdowns follow the server clock. */
  clockOffsetMs: number;
  byProduct: Record<string, FlashItemState>;
}

function toState(
  current: Omit<FlashRound, "items"> & { items: Array<FlashItem & { sold?: number }> },
  next: FlashRound,
  serverTime: string
): FlashSaleState {
  const items = current.items.map((i) => ({ ...i, sold: i.sold ?? 0 }));
  return {
    current: { ...current, items },
    next,
    clockOffsetMs: Date.parse(serverTime) - Date.now(),
    byProduct: Object.fromEntries(items.map((i) => [i.productId, i])),
  };
}

/**
 * Starts from the round the server page computed, then refreshes sold counts
 * from /api/flash-sale and rolls over when a round ends.
 */
export function useFlashSaleData(initial: { current: FlashRound; next: FlashRound; serverTime: string }): FlashSaleState {
  const [state, setState] = useState<FlashSaleState>(() => toState(initial.current, initial.next, initial.serverTime));

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/flash-sale", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { serverTime: string; current: FlashSaleState["current"]; next: FlashRound };
      setState(toState(data.current, data.next, data.serverTime));
    } catch {
      // Keep the last known round; the next poll tries again.
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
    const poll = setInterval(load, 30_000);
    return () => clearInterval(poll);
  }, [load]);

  // Reload right after the round ends so prices switch to the next round.
  useEffect(() => {
    const ms = Date.parse(state.current.endsAt) - (Date.now() + state.clockOffsetMs) + 1000;
    const timer = setTimeout(load, Math.max(1000, ms));
    return () => clearTimeout(timer);
  }, [state.current.endsAt, state.clockOffsetMs, load]);

  return state;
}

export const FlashSaleContext = createContext<FlashSaleState | null>(null);

/** Price the shop shows for a product right now (flash price during its round). */
export function useEffectivePrice(product: Pick<ApplianceProduct, "id" | "price">) {
  const sale = useContext(FlashSaleContext);
  const flash = sale?.byProduct[product.id];
  return useMemo(
    () => ({ price: flash ? flash.flashPrice : product.price, flash: flash ?? null, endsAt: sale?.current.endsAt }),
    [flash, product.price, sale?.current.endsAt]
  );
}

export { FLASH_PER_ORDER_LIMIT };

/** productId -> flash price for the running round (for cart totals). */
export function useFlashPriceMap(): Record<string, number> {
  const sale = useContext(FlashSaleContext);
  return useMemo(
    () => Object.fromEntries((sale?.current.items ?? []).map((i) => [i.productId, i.flashPrice])),
    [sale?.current.items]
  );
}
