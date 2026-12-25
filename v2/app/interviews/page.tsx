import Link from "next/link";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { STORIES } from "@/lib/stories";

export default function StoriesPage() {
  return (
    <div className="bg-white min-h-screen">
      <Navbar />
      <header className="bg-[#0f172a] text-white border-b-4 border-[#f97316] pt-32 pb-14">
        <div className="page-width">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">Alumni Stories</h1>
            <p className="text-lg sm:text-xl text-slate-300 leading-relaxed mt-4 max-w-3xl">Graduates of United International University on their work, their time on campus, and what they would tell students today.</p>
          </div>
        </div>
      </header>
      <main className="page-width py-16 lg:py-20">
        <ul className="max-w-6xl mx-auto divide-y divide-slate-300">
          {STORIES.map((s) => (
            <li key={s.id} className="py-12 first:pt-0 last:pb-0">
              <article className="grid sm:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr] gap-8 lg:gap-12 items-start">
                <Link href={`/interviews/${s.id}`} tabIndex={-1} aria-hidden className="block aspect-[4/5] w-44 sm:w-full bg-slate-100 overflow-hidden">
                  <img src={s.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                </Link>
                <div>
                  <p className="text-sm font-semibold text-slate-500">{s.topic} <span className="mx-2 text-slate-300">|</span> <time>{s.date}</time></p>
                  <h2 className="text-2xl sm:text-[32px] font-bold tracking-tight text-slate-900 leading-tight mt-3">
                    <Link href={`/interviews/${s.id}`} className="hover:text-[#c2410c] hover:underline underline-offset-4 decoration-2">{s.title}</Link>
                  </h2>
                  <p className="text-base font-semibold text-slate-700 mt-3">{s.name}, {s.role}</p>
                  <p className="text-[17px] text-slate-700 leading-[1.75] mt-4">{s.intro}</p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </div>
  );
}
