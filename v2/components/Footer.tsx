import Link from "next/link";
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

const linkClass = "inline-flex items-center gap-1.5 text-[15px] font-medium text-slate-400 hover:text-white transition-colors";

export default function Footer() {
  return (
    <footer className="bg-[#0b1120] text-white">
      <div className="page-width py-16 lg:py-20 grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:gap-16">
        <div className="space-y-7 max-w-sm">
          <Link href="/" aria-label="LinkedUIU home" className="inline-flex items-center gap-5 hover:opacity-80 transition-opacity">
            <img src="/assets/images/uiu_logo_tight.webp" alt="UIU" loading="lazy" className="h-10 w-auto brightness-0 invert" />
            <span className="w-px h-8 bg-white/15" />
            <img src="/assets/images/linkuiu_logo_tight.webp" alt="LinkedUIU" loading="lazy" className="h-10 w-auto brightness-0 invert" />
          </Link>
          <p className="text-[15px] font-medium text-slate-400 leading-relaxed">
            Where United International University alumni and students find each other, share jobs and stay in touch.
          </p>
          <ul className="space-y-3">
            <li><a href="mailto:alumni@uiu.ac.bd" className={linkClass}><Mail size={16} className="text-[#f97316]" /> alumni@uiu.ac.bd</a></li>
            <li className="flex items-center gap-1.5 text-[15px] font-medium text-slate-400"><MapPin size={16} className="text-[#f97316]" /> Dhaka, Bangladesh</li>
          </ul>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-sm font-black text-white mb-5">{column.title}</h2>
            <ul className="space-y-3.5">
              {column.links.map(({ name, href }) => (
                <li key={name}>
                  {href.startsWith("http")
                    ? <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{name} <ArrowUpRight size={14} /></a>
                    : <Link href={href} className={linkClass}>{name}</Link>}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-white/10">
        <div className="page-width py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm font-medium text-slate-500">
          <p>© 2026 LinkedUIU · United International University Alumni Association</p>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
