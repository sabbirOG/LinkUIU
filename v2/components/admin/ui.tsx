import { Loader2 } from "lucide-react";

export const card = "bg-white border border-slate-200 p-5 sm:p-6 rounded-2xl shadow-sm";
export const btn = "h-10 px-5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border disabled:opacity-50 whitespace-nowrap";
export const primary = `${btn} bg-slate-900 border-slate-900 text-white hover:bg-[#f97316] hover:border-[#f97316]`;
export const plain = `${btn} bg-white border-slate-200 text-slate-600 hover:border-[#f97316]/30`;
export const danger = `${btn} bg-red-50 border-red-100 text-red-500 hover:bg-red-100`;
export const field = "w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-medium outline-none focus:border-[#f97316] transition-all";
export const label = "text-[10px] font-bold text-slate-400 uppercase tracking-widest";
export const pill = "px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border";

/** What a list shows while it is loading, failed or empty. */
export function ListState({ loading, error, empty }: { loading: boolean; error: unknown; empty: string }) {
  if (loading) return <div className="py-24 flex justify-center"><Loader2 className="animate-spin text-[#f97316]" size={28} /></div>;
  return (
    <div className="py-24 text-center bg-white border border-dashed border-slate-200 rounded-3xl">
      <p className="text-sm text-slate-400 font-medium">{error ? "This list could not be loaded. Please try again." : empty}</p>
    </div>
  );
}
