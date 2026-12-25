"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authService, MIN_PASSWORD } from "@/lib/auth";
import { useGlobalStore } from "@/lib/store";
import { KeyRound } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function ResetPasswordPage() {
  const { userSession, isLoaded, notify } = useGlobalStore();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) return setError("The two passwords do not match.");
    setIsSaving(true);
    setError(null);
    try {
      await authService.setPassword(password);
      notify("Your password has been changed.");
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your password could not be changed. Please try again.");
      setIsSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-white">
      <Navbar />

      <section className="pt-32 pb-20 px-6 flex items-center justify-center min-h-[calc(100vh-80px)]">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center space-y-4">
             <div className="h-20 w-20 bg-orange-50 text-primary rounded-[1.5rem] flex items-center justify-center mx-auto shadow-sm">
                <KeyRound size={40} />
             </div>
             <h1 className="text-4xl font-extrabold tracking-tight">New Password</h1>
             <p className="text-slate-500 font-medium">Choose a new password for your account.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && <p role="alert" className="bg-red-50 border border-red-100 p-4 rounded-xl text-red-600 text-sm font-bold">{error}</p>}
            {isLoaded && !userSession ? (
              <p className="bg-slate-50 border border-slate-100 p-6 rounded-xl text-center text-sm text-slate-500 font-medium">
                This recovery link has expired or was already used.{" "}
                <Link href="/forgot-password" className="text-primary font-bold hover:underline">Request a new one</Link>
              </p>
            ) : (
              <>
                {[{ label: "New Password", value: password, set: setPassword }, { label: "Confirm Password", value: confirm, set: setConfirm }].map((field) => (
                  <div key={field.label} className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 pl-1">{field.label}</label>
                    <input
                      type="password"
                      required
                      minLength={MIN_PASSWORD}
                      value={field.value}
                      onChange={(e) => field.set(e.target.value)}
                      autoComplete="new-password"
                      aria-label={field.label}
                      className="w-full px-4 py-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none transition-all font-medium"
                    />
                  </div>
                ))}
                <button
                  type="submit"
                  disabled={isSaving || !isLoaded}
                  className="w-full bg-primary hover:bg-orange-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-orange-100 transition-all hover:-translate-y-1 active:translate-y-0 disabled:opacity-50"
                >
                  {isSaving ? "Saving..." : "Save New Password"}
                </button>
              </>
            )}
          </form>
        </div>
      </section>

      <Footer />
    </main>
  );
}
