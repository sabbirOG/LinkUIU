import Navbar from "./Navbar";
import Footer from "./Footer";

export default function LegalPage({ title, intro, updated, sections }: {
  title: string; intro: string; updated: string; sections: { heading: string; text: string }[];
}) {
  return (
    <div className="bg-white min-h-screen">
      <Navbar />
      <main className="page-width pt-36 pb-24">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-5xl sm:text-6xl font-black tracking-tighter text-slate-900">{title}</h1>
          <p className="text-lg font-medium text-slate-500 mt-5 leading-relaxed">{intro}</p>
          <p className="text-sm font-bold text-slate-400 mt-4">Last updated {updated}</p>
          <div className="mt-14 space-y-10">
            {sections.map((s) => (
              <section key={s.heading}>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">{s.heading}</h2>
                <p className="text-base font-medium text-slate-600 leading-relaxed mt-3">{s.text}</p>
              </section>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
