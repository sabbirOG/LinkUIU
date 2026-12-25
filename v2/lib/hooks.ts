"use client";

import { useEffect, useRef, useState } from "react";
import useSWRInfinite from "swr/infinite";
import { supabase } from "./supabase";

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

/**
 * Calls onChange when rows matching one of the filters change. When live updates are not available,
 * for example because the plan's connection limit is reached, it checks every 30 seconds instead.
 */
export function useLiveRows(name: string | null, table: string, filters: string[], onChange: () => void) {
  const latest = useRef(onChange);
  useEffect(() => { latest.current = onChange; });
  const filterKey = filters.join("|");

  useEffect(() => {
    if (!name) return;
    let isLive = false;
    let wasLive = false;
    const channel = supabase.channel(name);
    for (const filter of filterKey.split("|")) {
      channel.on("postgres_changes", { event: "*", schema: "public", table, filter }, () => latest.current());
    }
    channel.subscribe((status) => {
      isLive = status === "SUBSCRIBED";
      // Coming back after a gap: fetch what was missed.
      if (isLive && wasLive) latest.current();
      wasLive ||= isLive;
    });
    const poll = setInterval(() => { if (!isLive && !document.hidden) latest.current(); }, 30000);
    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [name, table, filterKey]);
}
