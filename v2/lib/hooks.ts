"use client";

import { useEffect, useState } from "react";
import useSWRInfinite from "swr/infinite";

/** Value that settles after the user stops typing, so search does not query on every key. */
export function useDebounced<T>(value: T, ms = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** A cached, de-duplicated list that loads one page at a time. Pass null as key to wait. */
export function usePaged<T extends { id: string }>(key: unknown[] | null, fetchPage: (page: number) => Promise<T[]>, size = 20) {
  const { data, error, isLoading, isValidating, setSize, mutate } = useSWRInfinite<T[], Error>(
    (page, previous) => (!key || (previous && previous.length < size) ? null : [...key, page]),
    (args: unknown[]) => fetchPage(args[args.length - 1] as number),
    { revalidateOnFocus: false, dedupingInterval: 5000, keepPreviousData: true },
  );
  const items = [...new Map((data ?? []).flat().map((item) => [item.id, item])).values()];
  const last = data?.[data.length - 1];
  return {
    items,
    error,
    isLoading: isLoading || !key,
    isLoadingMore: isValidating && !isLoading,
    hasMore: !!last && last.length === size,
    loadMore: () => setSize((n) => n + 1),
    /** Change the loaded items on screen without asking the server again. */
    patch: (change: (items: T[]) => T[]) => mutate((pages) => pages?.map(change), { revalidate: false }),
    refresh: () => mutate(),
  };
}
