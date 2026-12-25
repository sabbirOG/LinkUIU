import Link from "next/link";
import { ShieldAlert } from "lucide-react";

const button = "inline-flex h-12 px-8 bg-slate-900 hover:bg-[#f97316] text-white rounded-xl items-center justify-center font-bold text-sm transition-all shadow-sm";

/** Full-page message used for errors, missing pages and the sign-in wall. */
export default function StatusPanel({ title, message, href, action, onRetry }: {
  title: string; message: string; href?: string; action?: string; onRetry?: () => void;
}) {
  return (
    <div className="min-h-[70vh] flex-1 bg-[#f8f9fb] flex items-center justify-center font-sans p-6 text-center">
      <div className="max-w-md bg-white border border-slate-200 p-8 rounded-3xl shadow-sm">
        <div className="h-16 w-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <ShieldAlert size={28} />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">{title}</h2>
        <p className="text-sm font-medium text-slate-500 mb-8 leading-relaxed">{message}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {onRetry && <button onClick={onRetry} className={button}>Try Again</button>}
          {href && <Link href={href} className={button}>{action}</Link>}
        </div>
      </div>
    </div>
  );
}
