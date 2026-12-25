"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import { Field, FormError, PasswordField, SubmitButton } from "@/components/auth/fields";
import Captcha, { captchaEnabled } from "@/components/Captcha";
import { authService, UIU_EMAIL_EXAMPLE } from "@/lib/auth";
import { useGlobalStore } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const { userSession } = useGlobalStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string>();
  const [captchaRound, setCaptchaRound] = useState(0);

  // Covers both a fresh sign-in and visiting this page while already signed in.
  useEffect(() => {
    if (!userSession) return;
    // Return to the page they wanted. Only our own member pages: never an address from a link.
    const next = new URLSearchParams(window.location.search).get("next") ?? "";
    router.replace(/^\/dashboard(\/[\w-]+)*(\?[\w=%&.+-]*)?$/.test(next) ? next : "/dashboard");
  }, [userSession, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (captchaEnabled && !captchaToken) return setError("Please wait for the security check, then try again.");
    setLoading(true);
    setError(null);
    try {
      await authService.signIn(email, password, captchaToken);
    } catch (err) {
      setCaptchaRound((n) => n + 1);
      setError(err instanceof Error ? err.message : "Failed to sign in. Please check your credentials.");
      setLoading(false);
    }
  };

  return (
    <AuthShell headline="Your UIU network," accent="for life." title="Welcome back" subtitle="Use your UIU email address.">
      <form onSubmit={handleLogin} className="space-y-6">
        <FormError message={error} />
        <Field label="UIU email address" icon={Mail} type="email" autoComplete="email" placeholder={UIU_EMAIL_EXAMPLE} value={email} onChange={setEmail} />
        <PasswordField
          label="Password" icon={Lock} autoComplete="current-password" placeholder="Your password" value={password} onChange={setPassword}
          action={<Link href="/forgot-password" className="text-sm font-bold text-[#f97316] hover:underline">Forgot password?</Link>}
        />
        <Captcha key={captchaRound} onToken={setCaptchaToken} />
        <SubmitButton busy={loading}>Sign in</SubmitButton>
      </form>

      <p className="text-center text-sm font-medium text-slate-500 mt-10">
        New to LinkedUIU? <Link href="/register" className="text-[#f97316] font-bold hover:underline">Create an account</Link>
      </p>
    </AuthShell>
  );
}
