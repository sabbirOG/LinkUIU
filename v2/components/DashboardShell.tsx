"use client";

import { Loader2 } from "lucide-react";
import CompleteProfile from "./CompleteProfile";
import Navbar from "./Navbar";
import MobileBottomNav from "./MobileBottomNav";
import StatusPanel from "./StatusPanel";
import { useGlobalStore } from "@/lib/store";

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSuspended, userSession, currentUser, retryLoad } = useGlobalStore();

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-[#f97316] mb-4" size={32} />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Synchronizing Network...</p>
      </div>
    );
  }

  // This is a courtesy: the real protection is the database's row level security.
  if (!userSession) {
    return (
      <StatusPanel
        title="Authentication Required"
        message="This area is for UIU alumni and students. Please sign in to continue."
        href="/login"
        action="Proceed to Sign In"
      />
    );
  }

  if (isSuspended) {
    return <StatusPanel title="Account Suspended" message="Your account has been suspended by the alumni office. Please contact them if you think this is a mistake." href="/" action="Go Home" />;
  }

  if (!currentUser) {
    return (
      <StatusPanel
        title="Profile Unavailable"
        message="You are signed in, but we could not load your profile. Please check your connection and try again."
        onRetry={retryLoad}
      />
    );
  }

  if (!currentUser.dept) return <CompleteProfile />;

  return (
    // clip, not hidden: hidden would stop the page headers from sticking.
    <div className="min-h-screen bg-[#f8f9fb] overflow-x-clip">
      <Navbar />
      <main className="w-full pt-[64px] pb-20 lg:pb-0">{children}</main>
      <MobileBottomNav />
    </div>
  );
}
