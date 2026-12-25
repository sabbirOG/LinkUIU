import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";
import { ArrowUpRight, Mail, MapPin } from "lucide-react";

const COLUMNS: { title: string; links: { name: string; href: string }[] }[] = [
  { title: "Explore", links: [
    { name: "Alumni directory", href: "/dashboard/directory" },
    { name: "Jobs", href: "/dashboard/jobs" },
    { name: "Events", href: "/dashboard/events" },
    { name: "Alumni stories", href: "/interviews" },
  ] },
  { title: "Your account", links: [
    { name: "Sign in", href: "/login" },
    { name: "Create an account", href: "/register" },
    { name: "My profile", href: "/dashboard/profile/self" },
    { name: "Forgot password", href: "/forgot-password" },
  ] },
  { title: "University", links: [
    { name: "UIU website", href: "https://www.uiu.ac.bd" },
    { name: "About UIU", href: "https://www.uiu.ac.bd/about-uiu/" },
    { name: "Contact UIU", href: "https://www.uiu.ac.bd/contact-us/" },
  ] },
];

const linkClass = "inline-flex items-center gap-1.5 text-base font-medium text-slate-600 hover:text-[#f97316] transition-colors";

export default function Footer() {
  return (
    <footer className="bg-white border-t-4 border-[#f97316] text-slate-900">
      <div className="page-width py-14 lg:py-20 grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-20">
        <div>
          <Link href="/" aria-label="LinkedUIU home" className="inline-flex items-center gap-6 hover:opacity-80 transition-opacity">
            <img src="/assets/images/uiu_logo_tight.webp" alt="UIU" loading="lazy" className="h-14 w-auto" />
            <span className="w-px h-12 bg-slate-200" />
            <img src="/assets/images/linkuiu_logo_tight.webp" alt="LinkedUIU" loading="lazy" className="h-14 w-auto" />
          </Link>
          <p className="text-lg font-medium text-slate-600 leading-relaxed mt-7 max-w-md">
            A student-led network where UIU alumni and students find each other, share jobs and stay in touch.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex h-12 px-6 items-center gap-2.5 rounded-2xl bg-[#0f172a] text-white text-[15px] font-bold hover:bg-[#f97316] transition-colors"><Mail size={17} /> {CONTACT_EMAIL}</a>}
            <span className="inline-flex items-center gap-2 text-base font-medium text-slate-600"><MapPin size={18} className="text-[#f97316]" /> Dhaka, Bangladesh</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-10">
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="text-lg font-bold mb-5">{column.title}</h2>
              <ul className="space-y-3.5">
                {column.links.map(({ name, href }) => (
                  <li key={name}>
                    {href.startsWith("http")
                      ? <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{name} <ArrowUpRight size={15} className="text-slate-400" /></a>
                      : <Link href={href} className={linkClass}>{name}</Link>}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="bg-[#0f172a] text-slate-300">
        <div className="page-width py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm font-medium">
          <p>© 2026 LinkedUIU · An independent, student-led initiative of the UIU community.</p>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
