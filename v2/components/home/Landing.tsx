"use client";

import React, { useCallback, useState, useEffect, useRef } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Departments, GiveBack, Numbers, Questions, Stories, UpcomingEvents, Uses } from "./Sections";
import type { HomeFacts } from "@/lib/home";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";

import { useRouter } from "next/navigation";
import { useGlobalStore } from "@/lib/store";

export default function Landing({ facts }: { facts: HomeFacts }) {
  const { userSession, isLoaded } = useGlobalStore();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && userSession) {
      router.replace("/dashboard");
    }
  }, [isLoaded, userSession, router]);

  const featuredAlumni = [
    { "name": "Md. Tarek Hasan", "profession": "Software Engineer", "company": "Samsung R&D", "image": "alumni-tarek.jpg", "batch": "131", "id": "tarek-hasan" },
    { "name": "Md Mahbub Hossain", "profession": "Lead Engineer", "company": "Apple Inc. (USA)", "image": "alumni-mahbub.jpg", "batch": "083", "id": "mahbub-hossain" },
    { "name": "Zakir Hossen", "profession": "Software Development Engineer", "company": "Amazon", "image": "alumni-zakir.jpg", "batch": "161", "id": "zakir-hossen" },
    { "name": "Hasan Sonet", "profession": "Senior Programmer", "company": "CITS UIU", "image": "alumni-sonet.jpg", "batch": "092", "id": "hasan-sonet" },
    { "name": "Nizamuddin Rashid", "profession": "Additional Managing Director", "company": "United Group", "image": "alumni-nizamuddin.jpg", "batch": "052", "id": "nizamuddin-rashid" },
    { "name": "Md Faisal Kabir", "profession": "Assistant Professor", "company": "Penn State University", "image": "alumni-kabir.jpg", "batch": "101", "id": "faisal-kabir" },
    { "name": "Ashikur Rahman", "profession": "Senior Physical Design Engineer", "company": "Intel Corporation", "image": "alumni-ashikur.jpg", "batch": "121", "id": "ashikur-rahman" },
    { "name": "Achia Nila", "profession": "Founder", "company": "Women in Digital", "image": "alumni-nila.jpg", "batch": "112", "id": "achia-nila" },
    { "name": "Esfaquel Hoque", "profession": "AGM & Marketing Lead", "company": "RFL Group", "image": "alumni-esfaquel.jpg", "batch": "102", "id": "esfaquel-hoque" },
    { "name": "Foysal Ahamed", "profession": "Principal Software Engineer", "company": "TigerIT Bangladesh Limited", "image": "alumni-foysal.jpg", "batch": "091", "id": "foysal-ahamed" },
    { "name": "Mohammed Jawwadul Islam", "profession": "Associate Manager, IT Project Manager & Solution Architect", "company": "Robi Axiata PLC", "image": "alumni-jawwadul.jpg", "id": "jawwadul-islam" },
    { "name": "Ayman Chowdhury", "profession": "Director of Board Development", "company": "Board Intelligence", "image": "alumni-ayman.jpg", "id": "ayman-chowdhury" },
    { "name": "Sadia Ahmmed", "profession": "Gold Medalist, 2023", "company": "International Blockchain Olympiad", "image": "alumni-sadia.jpg", "id": "sadia-ahmmed" },
    { "name": "Sahid Hossain Mustakim", "profession": "Gold Medalist, 2023", "company": "International Blockchain Olympiad", "image": "alumni-ratul.jpg", "id": "sahid-hossain-mustakim" }
  ];
  
  const extendedAlumni = [...featuredAlumni, ...featuredAlumni, ...featuredAlumni];
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isHeld, setIsHeld] = useState(false);

  const frame = useRef(0);
  const release = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** A card fades as it leaves the row and comes back as it enters. */
  const fade = useCallback(() => {
    const row = scrollRef.current;
    if (!row) return;
    const edge = row.getBoundingClientRect();
    for (const card of Array.from(row.children) as HTMLElement[]) {
      const box = card.getBoundingClientRect();
      const shown = (Math.min(box.right, edge.right) - Math.max(box.left, edge.left)) / box.width;
      card.style.opacity = String(Math.min(1, Math.max(0, shown * 1.02)));
    }
  }, []);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    if (scrollRef.current) scrollRef.current.style.scrollSnapType = "";
  }, []);

  // The list is shown three times. Before the end of a copy is reached, jump back by exactly
  // one copy, which looks identical, so the row never runs out in either direction.
  const step = useCallback((direction: 1 | -1) => {
    const row = scrollRef.current;
    if (!row) return;
    cancelAnimationFrame(frame.current);
    const [first, second] = Array.from(row.children) as HTMLElement[];
    const card = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    const copy = card * (row.children.length / 3);
    row.style.scrollSnapType = "none"; // Snapping would fight the movement below.
    if (direction === 1 && row.scrollLeft >= copy * 2 - 5) row.scrollLeft -= copy;
    if (direction === -1 && row.scrollLeft < card) row.scrollLeft += copy;
    const from = row.scrollLeft;
    const to = (Math.round(from / card) + direction) * card;
    const length = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700;
    const begin = performance.now();
    const move = (now: number) => {
      const t = length ? Math.min(1, Math.max(0, now - begin) / length) : 1;
      row.scrollLeft = from + (to - from) * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
      if (t < 1) frame.current = requestAnimationFrame(move);
      else row.style.scrollSnapType = "";
    };
    frame.current = requestAnimationFrame(move);
  }, []);

  useEffect(() => {
    fade();
    window.addEventListener("resize", fade);
    return () => { window.removeEventListener("resize", fade); cancelAnimationFrame(frame.current); clearTimeout(release.current); };
  }, [fade]);

  useEffect(() => {
    if (isHeld || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A phone shows one card at a time, so it needs longer to be read.
    const pause = window.matchMedia("(max-width: 639px)").matches ? 2400 : 1400;
    const timer = setInterval(() => { if (!document.hidden) step(1); }, pause);
    return () => clearInterval(timer);
  }, [isHeld, step]);

  return (
    <div className="bg-white min-h-screen">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative min-h-screen flex items-center justify-center text-white overflow-hidden bg-slate-950">
        <div className="absolute inset-0 z-0">
          <img 
            src="/assets/images/banner.webp" 
            alt="UIU" 
            className="w-full h-full object-cover opacity-90" 
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/15 to-slate-950/80"></div>
          {/* Shade only where the text sits, so the photo stays clear around it. */}
          <div className="absolute inset-0 bg-slate-950/45 md:bg-transparent md:bg-[radial-gradient(ellipse_48%_52%_at_50%_50%,rgb(2_6_23/0.74),rgb(2_6_23/0.58)_55%,transparent)]"></div>
        </div>
        
        <div className="page-width relative z-10 text-center">
          <div className="inline-flex items-center mb-10 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/80 leading-none">Run by UIU students, for UIU alumni and students</span>
          </div>
          
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1] mb-8 animate-in fade-in zoom-in duration-1000">
            The Elite <span className="text-[#f97316]">Alumni Community</span> <br /> of UIU Graduates
          </h1>
          
          <p className="max-w-2xl mx-auto text-base sm:text-lg font-medium text-slate-200 leading-relaxed px-4 mb-12">
            A student-led network where UIU graduates and students find each other, share jobs and stay in touch.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center px-4">
            <Link href="/dashboard/directory" className="w-full sm:w-auto bg-[#f97316] hover:bg-orange-600 text-white px-10 py-4 rounded-xl font-bold text-sm transition-all shadow-xl active:scale-95">Explore Alumni Directory</Link>
            <Link href="/login" className="w-full sm:w-auto bg-white/5 hover:bg-white/10 text-white border border-white/20 px-10 py-4 rounded-xl font-bold text-sm transition-all active:scale-95">Sign In to LinkedUIU</Link>
          </div>
        </div>
      </section>

      {/* FEATURED ALUMNI */}
      <section className="pt-14 pb-8 lg:pt-20 lg:pb-12 bg-white relative overflow-hidden">
        <div className="page-width">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 md:gap-12 mb-5">
            <div className="space-y-4 text-left">
               <div className="text-[#f97316] font-black uppercase tracking-[0.3em] text-[11px]">
                  Global Footprint
               </div>
               <h2 className="text-5xl sm:text-7xl font-black text-slate-900 tracking-tighter leading-none">Institutional Leaders</h2>
            </div>
          </div>

          <div 
            ref={scrollRef}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") setIsHeld(true); }}
            onPointerLeave={() => setIsHeld(false)}
            onScroll={fade}
            onTouchStart={() => { clearTimeout(release.current); stop(); setIsHeld(true); }}
            onTouchEnd={() => { release.current = setTimeout(() => setIsHeld(false), 2000); }}
            onTouchCancel={() => { release.current = setTimeout(() => setIsHeld(false), 2000); }}
            onFocus={() => setIsHeld(true)}
            onBlur={() => setIsHeld(false)}
            className="flex gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory py-4"
          >
            {extendedAlumni.map((alumnus, i) => (
              <div key={i} className="shrink-0 snap-start [--n:1] sm:[--n:2] md:[--n:3] lg:[--n:4] xl:[--n:5] 2xl:[--n:6] w-[calc((100%-(var(--n)-1)*1.25rem)/var(--n))]">
                <Link href={`/dashboard/directory?q=${encodeURIComponent(alumnus.name)}`} className="h-full bg-slate-50 border border-slate-100 rounded-[28px] p-6 flex flex-col items-center text-center gap-5 hover:bg-white hover:border-[#f97316]/20 hover:shadow-lg transition-all duration-300 group">
                  <div className="h-20 w-20 rounded-3xl bg-white relative border border-slate-100 flex items-center justify-center text-3xl font-black text-slate-200 group-hover:rounded-[50%] group-hover:border-[#f97316] group-focus-visible:rounded-[50%] group-focus-visible:border-[#f97316] transition-all duration-300 overflow-hidden shadow-sm">
                    {alumnus.image ? (
                      <img 
                        src={`/assets/images/featured/thumb/${alumnus.image.replace(".jpg", ".webp")}`} 
                        alt={alumnus.name}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover bg-white group-hover:bg-[#f97316] group-focus-visible:bg-[#f97316] transition-colors duration-300"
                        onError={(e) => e.currentTarget.style.display = 'none'}
                      />
                    ) : null}
                    <span>{alumnus.name.charAt(0)}</span>
                  </div>
                  
                  <div className="space-y-1.5 flex-1">
                    <h4 className="text-base font-black text-slate-900 tracking-tight">{alumnus.name}</h4>
                    <p className="text-[10px] font-black text-[#f97316] uppercase tracking-widest leading-relaxed">{alumnus.profession}</p>
                    <p className="text-xs font-bold text-slate-400 tracking-tight italic">{alumnus.company}</p>
                  </div>
                </Link>
              </div>
            ))}
          </div>

          {/* Navigation Arrows - Centered and Smaller */}
          <div className="flex justify-center gap-3 mt-4">
             <button onClick={() => step(-1)} aria-label="Previous" className="h-10 w-10 bg-white border border-slate-100 text-slate-400 rounded-xl flex items-center justify-center hover:bg-slate-900 hover:text-white transition-all shadow-sm active:scale-90">
               <ChevronLeft size={18} />
             </button>
             <button onClick={() => step(1)} aria-label="Next" className="h-10 w-10 bg-white border border-slate-100 text-slate-400 rounded-xl flex items-center justify-center hover:bg-slate-900 hover:text-white transition-all shadow-sm active:scale-90">
               <ChevronRight size={18} />
             </button>
          </div>
        </div>
      </section>

      <Numbers facts={facts} />
      <Uses />
      <UpcomingEvents facts={facts} />
      <Stories />
      <GiveBack />
      <Departments />
      <Questions />

      {/* FOOTER CALL TO ACTION */}
      {/* Clean edges at the top and bottom, no fade. */}
      <section className="bg-[#0f172a] text-white relative overflow-hidden py-14 lg:py-24">
        <div className="absolute inset-0 bg-[radial-gradient(#f97316_0.5px,transparent_0.5px)] [background-size:28px_28px] opacity-10" />
        <div className="page-width relative z-10">
          <div className="lg:w-1/2">
            <h2 className="text-5xl sm:text-6xl 2xl:text-7xl font-black tracking-tighter leading-[1.02]">
              Stay close to UIU, <span className="text-[#f97316]">wherever you go.</span>
            </h2>
            <p className="text-lg font-medium text-slate-300 leading-relaxed mt-6 max-w-xl">
              Find classmates, hear about jobs from alumni, and join the next reunion. It takes about two minutes to start.
            </p>
            <ol className="mt-10 space-y-6">
              {[
                { title: "Create your account", text: "Sign up with your student ID, department and batch." },
                { title: "Complete your profile", text: "Add your role and company so classmates can find you." },
                { title: "Connect", text: "Message alumni, apply to jobs and join events." },
              ].map((item, i) => (
                <li key={item.title} className="flex gap-5">
                  <span className="h-11 w-11 shrink-0 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center font-black text-[#f97316]">{i + 1}</span>
                  <span>
                    <span className="block text-lg font-black tracking-tight">{item.title}</span>
                    <span className="block text-[15px] font-medium text-slate-400 mt-0.5">{item.text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="flex flex-col sm:flex-row gap-3 mt-12">
              <Link href="/register" className="h-14 px-8 rounded-2xl bg-[#f97316] hover:bg-orange-600 text-[15px] font-black flex items-center justify-center gap-2 transition-all active:scale-[0.99]">Create your account <ArrowRight size={18} /></Link>
              <Link href="/login" className="h-14 px-8 rounded-2xl border border-white/20 hover:bg-white/10 text-[15px] font-black flex items-center justify-center transition-all">Sign in</Link>
            </div>
          </div>
        </div>
        {/* No frame: the masks fade the drawing into the section on the sides that touch it. */}
        <img
          src="/assets/images/campus.svg"
          alt="Drawing of the UIU campus and football field in the evening"
          loading="lazy"
          className="relative lg:absolute lg:inset-y-0 lg:right-0 w-full lg:w-[64%] h-80 sm:h-[460px] lg:h-full -mt-10 lg:mt-0 object-cover object-bottom [mask-image:linear-gradient(to_bottom,transparent,#000_35%,#000_80%,transparent)] lg:[mask-image:linear-gradient(to_right,transparent_2%,#000_34%),linear-gradient(to_bottom,transparent,#000_22%,#000_84%,transparent)] lg:[mask-composite:intersect] pointer-events-none"
        />
      </section>

      <Footer />
    </div>
  );
}
