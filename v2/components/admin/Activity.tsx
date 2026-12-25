"use client";

import LoadMore from "@/components/LoadMore";
import { getClientErrors, getLog } from "@/lib/admin";
import { usePaged } from "@/lib/hooks";
import { cn, formatRelativeTime } from "@/lib/utils";
import { card, ListState } from "./ui";

export default function Activity() {
  const log = usePaged(["admin-log"], getLog);
  const errors = usePaged(["admin-errors"], getClientErrors);
  return (
    <div className="grid lg:grid-cols-2 gap-8 items-start">
      <section className="space-y-3 min-w-0">
        <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Staff activity</h2>
        {log.items.length === 0 && <ListState loading={log.isLoading} error={log.error} empty="Nothing yet." />}
        {log.items.map((l) => (
          <div key={l.id} className={cn(card, "break-words")}>
            <p className="text-sm font-bold text-slate-900">{l.action}</p>
            <p className="text-xs font-medium text-slate-400 mt-1">{l.admin?.name ?? "Former staff"} · {formatRelativeTime(l.createdAt)}</p>
          </div>
        ))}
        <LoadMore show={log.hasMore} loading={log.isLoadingMore} onClick={log.loadMore} />
      </section>
      <section className="space-y-3 min-w-0">
        <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">App errors members ran into</h2>
        {errors.items.length === 0 && <ListState loading={errors.isLoading} error={errors.error} empty="No errors in the last 30 days." />}
        {errors.items.map((e) => (
          <div key={e.id} className={cn(card, "break-words")}>
            <p className="text-sm font-mono text-slate-700">{e.message}</p>
            <p className="text-xs font-medium text-slate-400 mt-1">{e.path} · {e.times}× · last {formatRelativeTime(e.lastSeen)}</p>
          </div>
        ))}
        <LoadMore show={errors.hasMore} loading={errors.isLoadingMore} onClick={errors.loadMore} />
      </section>
    </div>
  );
}
