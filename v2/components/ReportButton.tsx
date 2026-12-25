"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Flag, X } from "lucide-react";
import { reportItem, type ReportType } from "@/lib/api";
import { useGlobalStore } from "@/lib/store";

export default function ReportButton({ type, id, className, children }: { type: ReportType; id: string; className?: string; children?: React.ReactNode }) {
  const { currentUser, attempt, notify } = useGlobalStore();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [isSending, setIsSending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !reason.trim()) return;
    setIsSending(true);
    if (await attempt(() => reportItem(currentUser.id, type, id, reason.trim()))) {
      setIsOpen(false);
      setReason("");
      notify("Thank you. The LinkedUIU team will review this.");
    }
    setIsSending(false);
  };

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} aria-label={`Report this ${type}`} title={`Report this ${type}`} className={className}>
        {children ?? <Flag size={16} />}
      </button>
      {isOpen && createPortal(
        <div data-overlay className="fixed inset-0 z-[130] flex items-center justify-center p-6 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsOpen(false)}>
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-white rounded-2xl p-8 shadow-2xl border border-slate-200 space-y-5 normal-case tracking-normal text-left">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">Report this {type}</h2>
              <button type="button" onClick={() => setIsOpen(false)} aria-label="Close" className="text-slate-400 hover:text-slate-600 bg-slate-100 p-2 rounded-full"><X size={18} /></button>
            </div>
            <textarea autoFocus required rows={4} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What is wrong with it?" aria-label="Reason" className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-[#f97316] resize-none" />
            <button disabled={isSending || !reason.trim()} className="w-full py-4 bg-[#0f172a] text-white rounded-xl text-[11px] font-black uppercase tracking-widest hover:bg-[#f97316] transition-all disabled:opacity-50">{isSending ? "Sending..." : "Send Report"}</button>
          </form>
        </div>,
        document.body,
      )}
    </>
  );
}
