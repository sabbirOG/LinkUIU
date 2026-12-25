import { Loader2 } from "lucide-react";

export default function LoadMore({ show, loading, onClick }: { show: boolean; loading: boolean; onClick: () => void }) {
  if (!show) return null;
  return (
    <div className="flex justify-center pt-8">
      <button
        onClick={onClick}
        disabled={loading}
        className="h-12 px-10 bg-white border border-slate-200 text-slate-900 rounded-xl text-[10px] font-black uppercase tracking-widest hover:border-[#f97316]/30 transition-all flex items-center justify-center disabled:opacity-50"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : "Load More"}
      </button>
    </div>
  );
}
