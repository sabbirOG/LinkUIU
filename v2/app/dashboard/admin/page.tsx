"use client";

import { useState } from "react";
import useSWR from "swr";
import { ShieldCheck } from "lucide-react";
import Activity from "@/components/admin/Activity";
import Events from "@/components/admin/Events";
import Members from "@/components/admin/Members";
import Reports from "@/components/admin/Reports";
import StatusPanel from "@/components/StatusPanel";
import { getStats, type Stats } from "@/lib/admin";
import { useGlobalStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const TABS = ["Members", "Events", "Reports", "Activity"] as const;
const FIGURES: { key: keyof Stats; label: string }[] = [
  { key: "members", label: "Members" }, { key: "joined_week", label: "Joined this week" }, { key: "waiting", label: "To verify" },
  { key: "reports", label: "Open reports" }, { key: "jobs", label: "Jobs" }, { key: "applications", label: "Applications" },
  { key: "events", label: "Upcoming events" }, { key: "suspended", label: "Suspended" },
];

export default function AdminPage() {
  const { isAdmin } = useGlobalStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Members");
  const { data: stats, mutate } = useSWR(isAdmin ? "admin-stats" : null, getStats);

  if (!isAdmin) return <StatusPanel title="Staff Only" message="This page is for the alumni office." href="/dashboard" action="Back to Feed" />;

  const refresh = () => { mutate(); };
  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      <div className="bg-white border-b border-slate-200 pt-8 pb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-[#f97316] font-black text-[10px] uppercase tracking-widest"><ShieldCheck size={14} strokeWidth={3} /> Alumni Office</div>
            <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-slate-900 leading-none">Control <span className="text-slate-200 font-normal">Center</span></h1>
          </div>
          <dl className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {FIGURES.map((f) => (
              <div key={f.key} className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col-reverse justify-end gap-1">
                <dt className="text-[9px] font-black uppercase tracking-widest text-slate-400">{f.label}</dt>
                <dd className="text-2xl font-black text-slate-900 tracking-tight">{stats ? stats[f.key].toLocaleString("en-US") : "–"}</dd>
              </div>
            ))}
          </dl>
          <div className="flex bg-slate-100 p-1 rounded-[16px] gap-1 overflow-x-auto no-scrollbar sm:w-fit">
            {TABS.map((t) => (
              <button key={t} onClick={() => setTab(t)} className={cn("flex-1 text-[9px] font-black uppercase tracking-widest transition-all py-3 px-5 sm:px-8 rounded-[12px]", tab === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600")}>{t}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {tab === "Members" && <Members onChange={refresh} />}
        {tab === "Events" && <Events onChange={refresh} />}
        {tab === "Reports" && <Reports onChange={refresh} />}
        {tab === "Activity" && <Activity />}
      </div>
    </div>
  );
}
