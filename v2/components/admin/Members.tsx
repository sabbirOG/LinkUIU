"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import LoadMore from "@/components/LoadMore";
import { getMembers, suspendMember, updateMember, type Member, type MemberFilter } from "@/lib/admin";
import { useDebounced, usePaged } from "@/lib/hooks";
import { useGlobalStore } from "@/lib/store";
import { cn, formatRelativeTime } from "@/lib/utils";
import { card, danger, field, ListState, pill, plain, primary } from "./ui";

const FILTERS: { key: MemberFilter; label: string }[] = [
  { key: "waiting", label: "To verify" }, { key: "all", label: "Everyone" },
  { key: "suspended", label: "Suspended" }, { key: "staff", label: "Staff" },
];

export default function Members({ onChange }: { onChange: () => void }) {
  const { attempt, notify } = useGlobalStore();
  const [filter, setFilter] = useState<MemberFilter>("waiting");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const q = useDebounced(search.trim());
  const list = usePaged(["admin-members", filter, q], (page) => getMembers(q, filter, page));

  const change = async (m: Member, action: () => Promise<void>, update: Partial<Member>, done: string) => {
    setBusy(m.id);
    if (await attempt(action)) {
      list.patch((items) => items.map((x) => (x.id === m.id ? { ...x, ...update } : x)));
      notify(done);
      onChange();
    }
    setBusy(null);
  };

  const suspend = (m: Member) => {
    if (m.suspended) return change(m, () => suspendMember(m.id, false, ""), { suspended: false }, `${m.name} has been restored.`);
    const why = window.prompt(`Suspend ${m.name}? They will lose all access until restored.\n\nReason (kept in the activity log):`);
    if (why?.trim()) return change(m, () => suspendMember(m.id, true, why.trim()), { suspended: true }, `${m.name} has been suspended.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email or student ID..." aria-label="Search members" className={cn(field, "pl-12")} />
        </div>
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl overflow-x-auto no-scrollbar">
          {FILTERS.map((f) => (
            <button key={f.key} onClick={() => setFilter(f.key)} className={cn("px-4 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all", filter === f.key ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600")}>{f.label}</button>
          ))}
        </div>
      </div>

      {list.items.length === 0 && <ListState loading={list.isLoading} error={list.error} empty={filter === "waiting" ? "No alumni are waiting to be verified." : "No members found."} />}
      {list.items.map((m) => (
        <div key={m.id} className={cn(card, "flex flex-col lg:flex-row lg:items-center justify-between gap-5")}>
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/dashboard/profile/${m.id}`} className="font-black text-slate-900 hover:text-[#f97316] transition-colors">{m.name}</Link>
              <span className={cn(pill, "bg-slate-50 border-slate-100 text-slate-500")}>{m.user_type}</span>
              {m.verified && <span className={cn(pill, "bg-green-50 border-green-100 text-green-600")}>Verified</span>}
              {m.suspended && <span className={cn(pill, "bg-red-50 border-red-100 text-red-500")}>Suspended</span>}
              {m.admin && <span className={cn(pill, "bg-orange-50 border-orange-100 text-[#f97316]")}>Staff</span>}
            </div>
            <p className="text-xs font-medium text-slate-500 break-words">
              {[m.email, m.student_id && `ID ${m.student_id}`, m.dept, m.batch && `Batch ${m.batch}`, `Joined ${formatRelativeTime(m.created_at)}`].filter(Boolean).join(" · ")}
            </p>
            {m.id_shared && <p className="text-xs font-bold text-red-500">Another account uses the same student ID. Check who this is before verifying.</p>}
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button disabled={busy === m.id} onClick={() => change(m, () => updateMember(m.id, !m.verified, m.user_type), { verified: !m.verified }, m.verified ? "Verification removed." : `${m.name} is now verified.`)} className={m.verified ? plain : primary}>
              {m.verified ? "Unverify" : "Verify"}
            </button>
            <button
              disabled={busy === m.id}
              onClick={() => {
                const next = m.user_type === "alumni" ? "student" : "alumni";
                if (window.confirm(`Change ${m.name} to ${next}?`)) change(m, () => updateMember(m.id, m.verified, next), { user_type: next }, `${m.name} is now ${next}.`);
              }}
              className={plain}
            >
              Make {m.user_type === "alumni" ? "student" : "alumni"}
            </button>
            {!m.admin && <button disabled={busy === m.id} onClick={() => suspend(m)} className={m.suspended ? plain : danger}>{m.suspended ? "Restore" : "Suspend"}</button>}
          </div>
        </div>
      ))}
      <LoadMore show={list.hasMore} loading={list.isLoadingMore} onClick={list.loadMore} />
    </div>
  );
}
