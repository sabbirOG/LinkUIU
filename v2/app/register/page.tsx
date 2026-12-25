"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Briefcase, Calendar, GraduationCap, IdCard, Lock, Mail, MailCheck, User } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import { Field, FormError, PasswordField, SubmitButton } from "@/components/auth/fields";
import Captcha, { captchaEnabled } from "@/components/Captcha";
import { authService, MIN_PASSWORD, UIU_EMAIL_EXAMPLE } from "@/lib/auth";
import DepartmentSelect from "@/components/DepartmentSelect";
import type { UserType } from "@/lib/types";
import { cn } from "@/lib/utils";

const TYPES: { value: UserType; label: string; text: string; icon: typeof User }[] = [
  { value: "alumni", label: "Alumni", text: "I have graduated", icon: Briefcase },
  { value: "student", label: "Student", text: "I am studying now", icon: GraduationCap },
];

export default function RegisterPage() {
  const [userType, setUserType] = useState<UserType>("alumni");
  const [fullName, setFullName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [dept, setDept] = useState("");
  const [batch, setBatch] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<"confirm" | "ready" | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string>();
  const [captchaRound, setCaptchaRound] = useState(0);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dept) return setError("Please choose your department.");
    if (captchaEnabled && !captchaToken) return setError("Please wait for the security check, then try again.");
    setIsLoading(true);
    setError(null);
    try {
      const mustConfirm = await authService.signUp({ email, password, fullName, studentId, userType, dept, batch, captchaToken });
      setDone(mustConfirm ? "confirm" : "ready");
    } catch (err) {
      setCaptchaRound((n) => n + 1);
      setError(err instanceof Error ? err.message : "An error occurred during registration. Please try again.");
    }
    setIsLoading(false);
  };

  if (done) {
    return (
      <AuthShell
        headline="Good to have" accent="you here."
        title={done === "confirm" ? "Check your email" : "You're in"}
        subtitle={done === "confirm"
          ? "We have sent you a confirmation link. Open it to activate your account, then sign in. If you already have an account, sign in instead."
          : "Your account is ready."}
      >
        <div className="h-20 w-20 rounded-3xl bg-green-50 border border-green-100 text-green-600 flex items-center justify-center mb-8"><MailCheck size={36} /></div>
        <Link href={done === "confirm" ? "/login" : "/dashboard"} className="w-full h-14 rounded-2xl bg-[#0f172a] text-white text-[15px] font-black flex items-center justify-center hover:bg-[#f97316] transition-all">
          {done === "confirm" ? "Go to sign in" : "Open LinkedUIU"}
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell wide headline="Start your professional" accent="trajectory." title="Create your account" subtitle="Join UIU alumni and students in one place.">
      <form onSubmit={handleRegister} className="space-y-5">
        <FormError message={error} />
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="text-sm font-bold text-slate-700 mb-2">I am joining as</legend>
          {TYPES.map(({ value, label, text, icon: Icon }) => (
            <label key={value} className={cn("cursor-pointer rounded-2xl border p-4 flex items-center gap-3 transition-all focus-within:ring-4 focus-within:ring-[#f97316]/10", userType === value ? "border-[#f97316] bg-orange-50/60" : "border-slate-200 hover:border-slate-300")}>
              <input type="radio" name="user-type" value={value} checked={userType === value} onChange={() => setUserType(value)} className="sr-only" />
              <span className={cn("h-10 w-10 shrink-0 rounded-xl flex items-center justify-center transition-all", userType === value ? "bg-[#f97316] text-white" : "bg-slate-100 text-slate-400")}><Icon size={18} /></span>
              <span>
                <span className="block text-sm font-black text-slate-900">{label}</span>
                <span className="hidden sm:block text-xs font-medium text-slate-500">{text}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="grid sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2"><Field label="Full name" icon={User} autoComplete="name" maxLength={100} placeholder="Alice Ahmed" value={fullName} onChange={setFullName} /></div>
          <div className="sm:col-span-2"><DepartmentSelect value={dept} onChange={setDept} /></div>
          <Field label="Student ID" icon={IdCard} inputMode="numeric" maxLength={20} pattern="[0-9 ]{6,20}" title="Your student ID, numbers only" placeholder="011 211 000" value={studentId} onChange={setStudentId} />
          <Field label="Batch" icon={Calendar} inputMode="numeric" pattern="[0-9]{3}" title="Three digits, for example 221" placeholder="For example 221" value={batch} onChange={setBatch} />
        </div>
        <Field label="UIU email address" icon={Mail} type="email" autoComplete="email" placeholder={UIU_EMAIL_EXAMPLE} value={email} onChange={setEmail} />
        <p className="!mt-2 text-sm font-medium text-slate-500">Only UIU email addresses can join, for alumni and students.</p>
        <PasswordField label="Password" icon={Lock} autoComplete="new-password" minLength={MIN_PASSWORD} placeholder={`At least ${MIN_PASSWORD} characters`} value={password} onChange={setPassword} />
        <Captcha key={captchaRound} onToken={setCaptchaToken} />
        <SubmitButton busy={isLoading}>Create account</SubmitButton>
      </form>
      <p className="text-center text-sm font-medium text-slate-500 mt-8">
        Already have an account? <Link href="/login" className="text-[#f97316] font-bold hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}
