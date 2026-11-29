import { useCallback, useEffect, useState } from "react";

export type ReviewSummaryMap = Record<string, { count: number; sum: number }>;

/** Real (customer) review counts per product, for ratings on product cards. */
export function useReviewSummary() {
  const [summary, setSummary] = useState<ReviewSummaryMap>({});

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/reviews", { cache: "no-store" });
      if (res.ok) setSummary(((await res.json()) as { summary: ReviewSummaryMap }).summary);
    } catch {
      // Cards fall back to demo reviews only.
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void reload();
  }, [reload]);

  return { summary, reload };
}
