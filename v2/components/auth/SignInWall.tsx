"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import AuthShell from "./AuthShell";
import { FormError } from "./fields";

const PAGES: [path: string, text: string][] = [
  ["/dashboard/directory", "find UIU alumni and students"],
  ["/dashboard/jobs", "see jobs posted by verified alumni"],
  ["/dashboard/applications", "see your job applications"],
  ["/dashboard/events", "see and join UIU events"],
  ["/dashboard/messages", "read and send messages"],
  ["/dashboard/connections", "see your connections"],
  ["/dashboard/notifications", "see your notifications"],
  ["/dashboard/profile", "see member profiles"],
];

/** Shown in place of any member page to someone who is not signed in. */
export default function SignInWall() {
  return (
    <Suspense>
      <Wall />
    </Suspense>
  );
}

function Wall() {
  const path = usePathname();
  const params = useSearchParams();
  // Supabase sends people back here with an error when a link from an email has expired.
  const wasRefused = params.has("error") || (typeof window !== "undefined" && window.location.hash.includes("error="));
  const query = wasRefused ? "" : params.toString();
  const purpose = PAGES.find(([start]) => path.startsWith(start))?.[1] ?? "see your feed";
  const button = "w-full h-14 rounded-2xl text-[15px] font-black flex items-center justify-center gap-2 transition-all active:scale-[0.99]";
  return (
    <AuthShell headline="Your UIU network," accent="for life." title="Sign in to continue" subtitle={`You need a LinkedUIU account to ${purpose}.`}>
      {wasRefused && <div className="mb-6"><FormError message="That link has expired or was already used. Please sign in, or ask for a new one." /></div>}
      <div className="space-y-3">
        <Link href={`/login?next=${encodeURIComponent(query ? `${path}?${query}` : path)}`} className={`${button} group bg-[#f97316] text-white shadow-lg shadow-orange-500/20 hover:bg-orange-600`}>
          Sign in <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
        </Link>
        <Link href="/register" className={`${button} border border-slate-200 text-slate-900 hover:bg-slate-50 hover:border-slate-300`}>Create an account</Link>
      </div>
      <p className="text-sm font-medium text-slate-500 mt-8 leading-relaxed">LinkedUIU is for UIU alumni and current students with a UIU email address. Joining is free.</p>
    </AuthShell>
  );
}
