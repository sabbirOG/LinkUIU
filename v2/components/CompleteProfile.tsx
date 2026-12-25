"use client";

import React, { useState } from "react";
import { completeProfile } from "@/lib/api";
import { DEPARTMENTS } from "@/lib/departments";
import { useGlobalStore } from "@/lib/store";
import type { UserType } from "@/lib/types";
import { cn } from "@/lib/utils";

const label = "text-[9px] font-black uppercase tracking-widest text-slate-400 pl-1";
const input = "w-full px-4 py-3 rounded-xl border border-slate-100 bg-slate-50 outline-none focus:ring-2 focus:ring-[#f97316]/10 transition-all font-medium text-slate-900 text-xs";

/** Asked once, for members whose account was created by staff, so they never filled in the registration form. */
export default function CompleteProfile() {
  const { attempt, retryLoad, signOut } = useGlobalStore();
  const [userType, setUserType] = useState<UserType>("alumni");
  const [dept, setDept] = useState(DEPARTMENTS[0].value);
  const [batch, setBatch] = useState("");
  const [studentId, setStudentId] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const saved = await attempt(() => completeProfile(userType, dept, batch.trim(), studentId));
    setIsSaving(false);
    if (saved) retryLoad();
  };

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-md bg-white border border-slate-200 p-8 rounded-3xl shadow-sm space-y-4">
        <div className="space-y-1 mb-6">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Complete Your Profile</h1>
          <p className="text-slate-500 text-xs font-medium tracking-wide">A few details so others at UIU can find you</p>
        </div>
        <div className="flex p-1 bg-slate-50 rounded-xl border border-slate-100">
          {(["alumni", "student"] as const).map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={userType === type}
              onClick={() => setUserType(type)}
              className={cn(
                "flex-1 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all",
                userType === type ? "bg-white shadow-sm text-[#f97316]" : "text-slate-400 hover:text-slate-600",
              )}
            >
              {type}
            </button>
          ))}
        </div>
        <label className="block space-y-1">
          <span className={label}>Department</span>
          <select value={dept} onChange={(e) => setDept(e.target.value)} className={input}>
            {DEPARTMENTS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className={label}>Batch</span>
            <input required pattern="[0-9]{3}" title="Three digits, for example 221" placeholder="Ex: 221" value={batch} onChange={(e) => setBatch(e.target.value)} className={input} />
          </label>
          <label className="block space-y-1">
            <span className={label}>Student ID</span>
            <input required maxLength={20} pattern="[0-9 ]{6,20}" title="Your student ID, numbers only" placeholder="011 211 000" value={studentId} onChange={(e) => setStudentId(e.target.value)} className={input} />
          </label>
        </div>
        <button disabled={isSaving} className="w-full bg-[#f97316] text-white font-black uppercase tracking-[0.2em] text-xs py-4 rounded-xl hover:bg-slate-900 transition-all disabled:opacity-50">
          {isSaving ? "Saving..." : "Continue"}
        </button>
        <button type="button" onClick={signOut} className="w-full text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-900">Sign Out</button>
      </form>
    </div>
  );
}
