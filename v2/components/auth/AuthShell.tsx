import Link from "next/link";
import { ArrowLeft, Briefcase, MessageSquare, Users } from "lucide-react";

const BENEFITS = [
  { icon: Users, title: "Alumni directory", text: "Find graduates by department, batch or company" },
  { icon: Briefcase, title: "Jobs from alumni", text: "Apply to openings posted by verified alumni" },
  { icon: MessageSquare, title: "Direct messages", text: "Ask for advice, a referral or a reunion" },
];

function Logo() {
  return (
    <Link href="/" className="self-start inline-flex items-center gap-4 rounded-2xl bg-white px-5 py-3 shadow-lg hover:opacity-90 transition-opacity" aria-label="LinkedUIU home">
      <img src="/assets/images/uiu_logo_tight.webp" alt="UIU" className="h-9 w-auto" />
      <span className="w-px h-6 bg-slate-200" />
      <img src="/assets/images/linkuiu_logo_tight.webp" alt="LinkedUIU" className="h-9 w-auto" />
    </Link>
  );
}

/** The full-screen frame shared by sign in, sign up and the password pages. */
export default function AuthShell({ headline, accent, title, subtitle, wide, children }: {
  headline: string; accent: string; title: string; subtitle: string; wide?: boolean; children: React.ReactNode;
}) {
  return (
    <main className="min-h-dvh w-full grid lg:grid-cols-2 bg-white">
      <section className="relative overflow-hidden bg-[#0f172a] text-white lg:sticky lg:top-0 lg:h-dvh">
        <img src="/assets/images/banner.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a] via-[#0f172a]/80 to-[#0f172a]/50" />
        <div className="absolute inset-0 bg-[radial-gradient(#f97316_0.5px,transparent_0.5px)] [background-size:28px_28px] opacity-10" />

        <div className="relative h-full flex flex-col justify-between gap-10 px-6 py-8 sm:px-10 lg:p-14 2xl:p-20">
          <Logo />
          <div className="space-y-10 2xl:space-y-14">
            <p className="text-4xl sm:text-5xl xl:text-6xl 2xl:text-7xl font-black tracking-tighter leading-[1.02]">
              {headline} <span className="block text-[#f97316]">{accent}</span>
            </p>
            <ul className="hidden lg:grid gap-6 max-w-md">
              {BENEFITS.map(({ icon: Icon, title: name, text }) => (
                <li key={name} className="flex items-center gap-4">
                  <span className="h-12 w-12 shrink-0 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-[#f97316]"><Icon size={20} /></span>
                  <span>
                    <span className="block text-sm font-black tracking-tight">{name}</span>
                    <span className="block text-sm font-medium text-slate-400 mt-0.5">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="hidden lg:block text-xs font-medium text-slate-500">An independent, student-led initiative of the UIU community.</p>
        </div>
      </section>

      <section className="flex flex-col px-6 py-8 sm:px-10 lg:px-14 lg:min-h-dvh">
        <Link href="/" className="self-start lg:self-end inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-[#f97316] transition-colors">
          <ArrowLeft size={14} /> Back to home
        </Link>
        <div className={`w-full mx-auto my-auto py-10 ${wide ? "max-w-xl" : "max-w-md"}`}>
          <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tighter">{title}</h1>
          <p className="text-base font-medium text-slate-500 mt-3 mb-9">{subtitle}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
