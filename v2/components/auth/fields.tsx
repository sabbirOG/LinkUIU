"use client";

import React, { useId, useState } from "react";
import { AlertCircle, ArrowRight, ChevronDown, Eye, EyeOff, Loader2, type LucideIcon } from "lucide-react";

const box = "w-full h-14 rounded-2xl border border-slate-200 bg-slate-50 pl-12 pr-4 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:bg-white focus:border-[#f97316] focus:ring-4 focus:ring-[#f97316]/10";
const iconClass = "absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:text-[#f97316] transition-colors";

function Labelled({ label, id, icon: Icon, action, children }: { label: string; id: string; icon: LucideIcon; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-bold text-slate-700">{label}</label>
        {action}
      </div>
      <div className="relative group">
        <Icon size={18} className={iconClass} />
        {children}
      </div>
    </div>
  );
}

interface FieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "id" | "className"> {
  label: string; icon: LucideIcon; action?: React.ReactNode; onChange: (value: string) => void;
}

export function Field({ label, icon, action, onChange, ...input }: FieldProps) {
  const id = useId();
  return (
    <Labelled label={label} id={id} icon={icon} action={action}>
      <input id={id} required onChange={(e) => onChange(e.target.value)} className={box} {...input} />
    </Labelled>
  );
}

export function PasswordField({ label, icon, action, onChange, ...input }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <Labelled label={label} id={id} icon={icon} action={action}>
      <input id={id} required type={visible ? "text" : "password"} onChange={(e) => onChange(e.target.value)} className={`${box} pr-14`} {...input} />
      <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-900 transition-colors">
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </Labelled>
  );
}

export function SelectField({ label, icon, value, onChange, options }: {
  label: string; icon: LucideIcon; value: string; onChange: (value: string) => void; options: { value: string; label: string }[];
}) {
  const id = useId();
  return (
    <Labelled label={label} id={id} icon={icon}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${box} appearance-none pr-10 truncate cursor-pointer`}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
    </Labelled>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-center gap-3 bg-red-50 border border-red-100 p-4 rounded-2xl text-red-600 text-sm font-bold">
      <AlertCircle size={18} className="shrink-0" /> {message}
    </p>
  );
}

export function SubmitButton({ busy, disabled, children }: { busy: boolean; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button disabled={busy || disabled} className="group w-full h-14 rounded-2xl bg-[#f97316] text-white text-[15px] font-black flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 hover:bg-orange-600 active:scale-[0.99] transition-all disabled:opacity-60">
      {busy ? <Loader2 size={20} className="animate-spin" aria-label="Please wait" /> : <>{children} <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></>}
    </button>
  );
}
