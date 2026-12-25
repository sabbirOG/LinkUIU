import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";
import Footer from "./Footer";
import Navbar from "./Navbar";

export interface LegalSection { heading: string; text?: string; points?: string[] }

const slug = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Follows the page format of www.uiu.ac.bd: centred title and introduction, a dark band, then the text. */
export default function LegalPage({ title, intro, updated, other, sections }: {
  title: string; intro: string; updated: string; other: { name: string; href: string }; sections: LegalSection[];
}) {
  const all: LegalSection[] = CONTACT_EMAIL
    ? [...sections, { heading: "Contact us", text: `Write to the LinkedUIU student team at ${CONTACT_EMAIL}. We are students, so please allow a few days for a reply.` }]
    : sections;
  return (
    <div className="bg-white min-h-screen">
      <Navbar />
      <main className="pt-32 lg:pt-36">
        <header className="page-width text-center pb-14">
          <h1 className="text-[40px] sm:text-5xl font-bold tracking-tight text-black">{title}</h1>
          <p className="text-lg sm:text-[22px] font-medium text-slate-800 leading-relaxed mt-6 max-w-4xl mx-auto">{intro}</p>
          <p className="text-base text-slate-500 mt-5">Last updated: {updated}</p>
        </header>

        <section className="bg-[#0f172a] text-white border-t-4 border-[#f97316]">
          <div className="page-width py-12 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold">LinkedUIU is a student project, not an official UIU website</h2>
            <p className="text-lg font-medium text-slate-200 leading-relaxed mt-4 max-w-4xl mx-auto">
              It belongs to, and is led by, students of United International University. The university does not own, run, approve or take
              responsibility for it. For official information, always use the university&apos;s own website.
            </p>
            <a href="https://www.uiu.ac.bd" target="_blank" rel="noopener noreferrer" className="inline-flex h-14 px-10 items-center bg-[#f97316] hover:bg-orange-600 text-lg font-bold mt-8 transition-colors">Go to the official UIU website</a>
          </div>
        </section>

        <div className="page-width py-16 lg:py-20">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-[280px_1fr] gap-12 lg:gap-16 items-start">
            <nav aria-label="On this page" className="lg:sticky lg:top-28 border-l-4 border-[#f97316] pl-6">
              <p className="text-lg font-bold text-black mb-4">On this page</p>
              <ol className="space-y-2.5">
                {all.map((s, i) => (
                  <li key={s.heading}><a href={`#${slug(s.heading)}`} className="text-base font-medium text-slate-600 hover:text-[#f97316] transition-colors">{i + 1}. {s.heading}</a></li>
                ))}
              </ol>
            </nav>
            <div className="divide-y divide-slate-300">
              {all.map((s, i) => (
                <section key={s.heading} id={slug(s.heading)} className="scroll-mt-28 py-9 first:pt-0">
                  <h2 className="text-2xl sm:text-[28px] font-bold text-black">{i + 1}. {s.heading}</h2>
                  {s.text && <p className="text-[17px] text-slate-800 leading-[1.8] mt-4">{s.text}</p>}
                  {s.points && (
                    <ul className="list-disc pl-6 mt-4 space-y-2.5 marker:text-[#f97316]">
                      {s.points.map((p) => <li key={p} className="text-[17px] text-slate-800 leading-[1.8] pl-1">{p}</li>)}
                    </ul>
                  )}
                </section>
              ))}
              <p className="pt-9 text-[17px] text-slate-800">Read next: <Link href={other.href} className="font-bold text-[#c2410c] hover:underline">{other.name}</Link></p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
