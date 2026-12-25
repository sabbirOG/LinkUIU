"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, MailCheck } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import { Field, FormError, SubmitButton } from "@/components/auth/fields";
import Captcha, { captchaEnabled } from "@/components/Captcha";
import { authService, UIU_EMAIL_EXAMPLE } from "@/lib/auth";

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string>();
  const [captchaRound, setCaptchaRound] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (captchaEnabled && !captchaToken) return setError("Please wait for the security check, then try again.");
    setIsSending(true);
    setError(null);
    try {
      await authService.sendPasswordReset(email, captchaToken);
      setSubmitted(true);
    } catch (err) {
      setCaptchaRound((n) => n + 1);
      setError(err instanceof Error ? err.message : "The email could not be sent. Please try again.");
    }
    setIsSending(false);
  };

  return (
    <AuthShell
      headline="Back in" accent="a minute."
      title={submitted ? "Check your email" : "Forgot your password?"}
      subtitle={submitted ? "If an account exists for that address, we have sent it a link to choose a new password." : "Enter your UIU email and we will send you a link to choose a new one."}
    >
      {submitted ? (
        <>
          <div className="h-20 w-20 rounded-3xl bg-green-50 border border-green-100 text-green-600 flex items-center justify-center mb-8"><MailCheck size={36} /></div>
          <button onClick={() => { setSubmitted(false); setCaptchaRound((n) => n + 1); }} className="w-full h-14 rounded-2xl border border-slate-200 text-[15px] font-bold text-slate-900 hover:bg-slate-50 transition-all">Send it again</button>
        </>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <FormError message={error} />
          <Field label="UIU email address" icon={Mail} type="email" autoComplete="email" placeholder={UIU_EMAIL_EXAMPLE} value={email} onChange={setEmail} />
          <Captcha key={captchaRound} onToken={setCaptchaToken} />
          <SubmitButton busy={isSending}>Send link</SubmitButton>
        </form>
      )}
      <p className="text-center text-sm font-medium text-slate-500 mt-8">
        Remembered it? <Link href="/login" className="text-[#f97316] font-bold hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}
