import Link from "next/link";
import { TriangleAlert } from "lucide-react";

const button = "h-14 px-8 rounded-2xl text-[15px] font-black flex items-center justify-center transition-all active:scale-[0.99]";

/** Full-page message for errors, missing pages and blocked access. */
export default function StatusPanel({ title, message, href, action, onRetry }: {
  title: string; message: string; href?: string; action?: string; onRetry?: () => void;
}) {
  return (
    <div className="min-h-[80vh] flex-1 bg-white flex items-center justify-center px-6 py-16 text-center relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(#f97316_0.5px,transparent_0.5px)] [background-size:28px_28px] opacity-10" />
      <div className="relative max-w-lg">
        <div className="h-20 w-20 bg-[#0f172a] text-[#f97316] rounded-3xl flex items-center justify-center mx-auto mb-8"><TriangleAlert size={32} /></div>
        <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tighter">{title}</h1>
        <p className="text-base font-medium text-slate-500 mt-4 mb-10 leading-relaxed">{message}</p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          {onRetry && <button onClick={onRetry} className={`${button} bg-[#f97316] text-white hover:bg-orange-600`}>Try again</button>}
          {href && <Link href={href} className={`${button} ${onRetry ? "border border-slate-200 text-slate-900 hover:bg-slate-50" : "bg-[#f97316] text-white hover:bg-orange-600"}`}>{action}</Link>}
        </div>
      </div>
    </div>
  );
}
