"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import { FormError, PasswordField, SubmitButton } from "@/components/auth/fields";
import { authService, MIN_PASSWORD } from "@/lib/auth";
import { useGlobalStore } from "@/lib/store";

export default function ResetPasswordPage() {
  const { userSession, isLoaded, notify } = useGlobalStore();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isExpired = isLoaded && !userSession;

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
    <AuthShell
      headline="Back in" accent="a minute."
      title={isExpired ? "This link has expired" : "Choose a new password"}
      subtitle={isExpired ? "Recovery links work once and only for a short time." : `Use at least ${MIN_PASSWORD} characters.`}
    >
      {isExpired ? (
        <Link href="/forgot-password" className="w-full h-14 rounded-2xl bg-[#f97316] text-white text-[15px] font-black flex items-center justify-center hover:bg-orange-600 transition-all">Request a new link</Link>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <FormError message={error} />
          <PasswordField label="New password" icon={Lock} autoComplete="new-password" minLength={MIN_PASSWORD} value={password} onChange={setPassword} />
          <PasswordField label="Repeat new password" icon={Lock} autoComplete="new-password" minLength={MIN_PASSWORD} value={confirm} onChange={setConfirm} />
          <SubmitButton busy={isSaving} disabled={!isLoaded}>Save new password</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
