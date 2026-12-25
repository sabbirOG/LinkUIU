"use client";

import Link from "next/link";
import { FileSearch, FileText, Loader2 } from "lucide-react";
import LoadMore from "./LoadMore";
import { getReceivedApplications, getResumeUrl, setApplicationStatus } from "@/lib/api";
import { usePaged } from "@/lib/hooks";
import { useGlobalStore } from "@/lib/store";
import { cn, formatRelativeTime } from "@/lib/utils";

const action = "h-11 px-5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border";

/** Applications to jobs the signed-in member posted. */
export default function ReceivedApplications({ me }: { me: string }) {
  const { attempt } = useGlobalStore();
  const list = usePaged(["received-applications", me], (page) => getReceivedApplications(me, page));

  const openResume = (path: string) => {
    // Opened before the request: browsers block windows that appear after waiting.
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    attempt(async () => {
      try {
        const url = await getResumeUrl(path);
        if (tab) tab.location.href = url;
        else window.location.href = url;
      } catch (err) {
        tab?.close();
        throw err;
      }
    });
  };

  const setStatus = async (id: string, status: "Hired" | "Rejected") => {
    if (await attempt(() => setApplicationStatus(id, status))) {
      list.patch((items) => items.map((a) => (a.id === id ? { ...a, status } : a)));
    }
  };

  if (list.isLoading) return <div className="py-32 flex justify-center"><Loader2 className="animate-spin text-[#f97316]" size={28} /></div>;
  if (!list.items.length) {
    return (
      <div className="py-32 text-center space-y-4 bg-white border border-dashed border-slate-200 rounded-[3rem]">
        <FileSearch size={48} className="mx-auto text-slate-100" />
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">
          {list.error ? "Could not load applications" : "No one has applied to your jobs yet"}
        </p>
      </div>
    );
  }

  return (
    <>
      {list.items.map((app) => (
        <div key={app.id} className="bg-white border border-slate-100 p-8 rounded-[3rem] shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Link href={`/dashboard/profile/${app.applicant?.id}`} className="text-xl font-black text-[#0f172a] tracking-tight hover:text-[#f97316] transition-colors">
                {app.applicant?.name}
              </Link>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">
                <span className="text-[#f97316]">{app.jobTitle}</span> · {formatRelativeTime(app.appliedAt)}
              </p>
            </div>
            <span className="px-5 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-[0.2em] border bg-orange-50 text-[#f97316] border-orange-100">{app.status}</span>
          </div>
          {app.coverLetter && <p className="text-sm font-medium text-slate-600 leading-relaxed whitespace-pre-wrap break-words">{app.coverLetter}</p>}
          <div className="flex flex-wrap gap-2">
            {app.resumePath && (
              <button onClick={() => openResume(app.resumePath)} className={cn(action, "bg-slate-900 border-slate-900 text-white hover:bg-[#f97316] flex items-center gap-2")}>
                <FileText size={14} /> Resume
              </button>
            )}
            {app.status !== "Hired" && <button onClick={() => setStatus(app.id, "Hired")} className={cn(action, "bg-green-50 border-green-100 text-green-600")}>Hire</button>}
            {app.status !== "Rejected" && <button onClick={() => setStatus(app.id, "Rejected")} className={cn(action, "bg-red-50 border-red-100 text-red-500")}>Reject</button>}
          </div>
        </div>
      ))}
      <LoadMore show={list.hasMore} loading={list.isLoadingMore} onClick={list.loadMore} />
    </>
  );
}
