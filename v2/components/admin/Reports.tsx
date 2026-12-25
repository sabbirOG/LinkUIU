"use client";

import Link from "next/link";
import LoadMore from "@/components/LoadMore";
import { getReports, resolveReport, suspendMember, type Report } from "@/lib/admin";
import { usePaged } from "@/lib/hooks";
import { useGlobalStore } from "@/lib/store";
import { cn, formatRelativeTime } from "@/lib/utils";
import { card, danger, ListState, pill, plain } from "./ui";

export default function Reports({ onChange }: { onChange: () => void }) {
  const { attempt, notify } = useGlobalStore();
  const list = usePaged(["admin-reports"], getReports);

  const act = async (r: Report, action: () => Promise<void>, done: string) => {
    if (!(await attempt(action))) return;
    // One decision closes every report about the same item.
    list.patch((items) => items.filter((x) => x.item_id !== r.item_id));
    notify(done);
    onChange();
  };

  return (
    <div className="space-y-4">
      {list.items.length === 0 && <ListState loading={list.isLoading} error={list.error} empty="No open reports." />}
      {list.items.map((r) => (
        <div key={r.id} className={cn(card, "space-y-4")}>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <span className={cn(pill, "bg-orange-50 border-orange-100 text-[#f97316]")}>{r.item_type}</span>
            Reported by {r.reporter} · {formatRelativeTime(r.created_at)}
          </div>
          <p className="text-sm font-bold text-slate-900 break-words">“{r.reason}”</p>
          <div className="bg-slate-50 rounded-xl px-4 py-3 text-sm text-slate-600 whitespace-pre-wrap break-words">
            {r.author_id ? <Link href={`/dashboard/profile/${r.author_id}`} className="font-black text-slate-900 hover:text-[#f97316]">{r.author}</Link> : "This item has already been deleted."}
            {r.preview && <p className="mt-1">{r.preview}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {r.author_id && r.item_type !== "member" && (
              <button onClick={() => window.confirm(`Remove this ${r.item_type}? This cannot be undone.`) && act(r, () => resolveReport(r.id, true), "Removed.")} className={danger}>Remove {r.item_type}</button>
            )}
            {r.author_id && (
              <button
                onClick={() => window.confirm(`Suspend ${r.author}? They will lose all access until restored.`) && act(r, async () => {
                  await suspendMember(r.author_id!, true, `Reported: ${r.reason}`);
                  await resolveReport(r.id, false);
                }, `${r.author} has been suspended.`)}
                className={danger}
              >
                Suspend member
              </button>
            )}
            <button onClick={() => act(r, () => resolveReport(r.id, false), "Report closed.")} className={plain}>Close, no action</button>
          </div>
        </div>
      ))}
      <LoadMore show={list.hasMore} loading={list.isLoadingMore} onClick={list.loadMore} />
    </div>
  );
}
