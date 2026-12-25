import Link from "next/link";
import { ArrowRight, Briefcase, CalendarDays, Clock, GraduationCap, MapPin, MessageSquare, Mic, Plus, Search } from "lucide-react";
import { DEPARTMENTS } from "@/lib/departments";
import { CONTACT_EMAIL } from "@/lib/site";
import type { HomeFacts } from "@/lib/home";

const heading = "text-4xl sm:text-5xl 2xl:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08]";
const lead = "text-lg font-medium text-slate-500 leading-relaxed mt-4 max-w-2xl";
const more = "inline-flex items-center gap-2 text-[15px] font-bold text-[#f97316] hover:text-orange-700 transition-colors shrink-0";

/** Real totals, shown only once they are large enough to mean something. */
export function Numbers({ facts }: { facts: HomeFacts }) {
  const figures = [
    { value: facts.members, label: "members" }, { value: facts.alumni, label: "verified alumni" }, { value: facts.jobs, label: "jobs shared" },
  ].filter((f) => f.value >= 10);
  if (facts.members < 100) return null;
  return (
    <section className="bg-white text-[#0f172a]">
      <dl className="page-width py-12 flex flex-wrap justify-around gap-10 text-center">
        {figures.map((f) => (
          <div key={f.label} className="flex flex-col-reverse">
            <dt className="text-base font-medium text-slate-500">{f.label}</dt>
            <dd className="text-5xl font-extrabold tracking-tight">{f.value.toLocaleString("en-US")}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const USES = [
  { icon: Search, title: "Find anyone from UIU", text: "Search by name, company, department or batch, and see where people work now.", href: "/dashboard/directory" },
  { icon: Briefcase, title: "Hear about jobs early", text: "Apply to openings posted by verified alumni, and follow your applications in one place.", href: "/dashboard/jobs" },
  { icon: MessageSquare, title: "Ask someone who knows", text: "Message a senior about a company, a master's programme or a career change.", href: "/dashboard/messages" },
  { icon: CalendarDays, title: "Show up in person", text: "See reunions, talks and workshops, and register in one click.", href: "/dashboard/events" },
];

export function Uses() {
  return (
    <section className="bg-[linear-gradient(to_bottom,#fff,#f4f6fa_22%,#f4f6fa_78%,#fff)] py-28">
      <div className="page-width grid lg:grid-cols-[2fr_3fr] gap-12 xl:gap-20">
        <div className="lg:sticky lg:top-32 self-start">
          <h2 className={heading}>What you can do here</h2>
          <p className={lead}>LinkedUIU is one place for everyone who studied at UIU, and everyone who is studying there now.</p>
        </div>
        <ul className="divide-y divide-slate-200 border-y border-slate-200">
          {USES.map(({ icon: Icon, title, text, href }) => (
            <li key={title}>
              <Link href={href} className="group flex items-center gap-6 py-8">
                <span className="h-14 w-14 shrink-0 rounded-2xl bg-white border border-slate-200 text-[#f97316] flex items-center justify-center group-hover:bg-[#f97316] group-hover:text-white group-hover:border-[#f97316] transition-colors"><Icon size={22} /></span>
                <span className="flex-1">
                  <span className="block text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{title}</span>
                  <span className="block text-base font-medium text-slate-500 mt-1.5 leading-relaxed">{text}</span>
                </span>
                <ArrowRight size={20} className="hidden sm:block text-slate-300 group-hover:text-[#f97316] group-hover:translate-x-1 transition-all" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function UpcomingEvents({ facts }: { facts: HomeFacts }) {
  return (
    <section className="bg-white py-24">
      <div className="page-width">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
          <div>
            <h2 className={heading}>Upcoming events</h2>
            <p className={lead}>Reunions, talks and workshops for UIU alumni and students.</p>
          </div>
          <Link href="/dashboard/events" className={more}>All events <ArrowRight size={18} /></Link>
        </div>
        {facts.events.length ? (
          <ul className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            {facts.events.map((e) => (
              <li key={e.id}>
                <Link href="/dashboard/events" className="group h-full flex gap-6 p-7 rounded-3xl border border-slate-200 hover:border-[#f97316]/40 hover:shadow-lg transition-all">
                  <span className="h-20 w-20 shrink-0 rounded-2xl bg-[#0f172a] text-white flex flex-col items-center justify-center">
                    <span className="text-3xl font-extrabold text-[#f97316] leading-none">{e.day}</span>
                    <span className="text-sm font-bold mt-1">{e.month}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xl font-bold tracking-tight text-slate-900 group-hover:text-[#f97316] transition-colors">{e.title}</span>
                    <span className="flex items-center gap-2 text-[15px] font-medium text-slate-500 mt-3"><Clock size={15} /> {e.time}</span>
                    <span className="flex items-center gap-2 text-[15px] font-medium text-slate-500 mt-1.5"><MapPin size={15} /> {e.location}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="relative overflow-hidden rounded-[32px] bg-[#0f172a] text-white">
            <img src="/assets/images/uiu-godhuli.webp" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-50" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0f172a] via-[#0f172a]/80 to-[#0f172a]/20" />
            <div className="relative p-10 sm:p-16 max-w-2xl">
              <p className="text-3xl font-extrabold tracking-tight">The next event will appear here</p>
              <p className="text-lg font-medium text-slate-300 mt-3 leading-relaxed">Create an account and you can register as soon as one is announced.</p>
              <Link href="/register" className="mt-8 inline-flex h-14 px-8 rounded-2xl bg-[#f97316] hover:bg-orange-600 text-[15px] font-bold items-center transition-colors">Create an account</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const STORIES = [
  { id: 1, name: "Md Faisal Kabir", role: "Assistant Professor, Penn State", image: "alumni-kabir", quote: "The foundation built at UIU wasn't just technical. It was about the resilience to compete on the world stage." },
  { id: 2, name: "Achia Nila", role: "Founder, Women in Digital", image: "alumni-nila", quote: "Your network is your net worth in the global economy. UIU gave me the starting capital." },
  { id: 3, name: "Zakir Hossen", role: "Software Engineer, Amazon", image: "alumni-zakir", quote: "Consistency is more powerful than brilliance. The culture of hard work at UIU stayed with me." },
];

export function Stories() {
  return (
    <section className="bg-[linear-gradient(to_bottom,#fff,#f4f6fa_22%,#f4f6fa_78%,#fff)] py-28">
      <div className="page-width">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
          <div>
            <h2 className={heading}>Alumni stories</h2>
            <p className={lead}>How three graduates got from UIU to where they are now.</p>
          </div>
          <Link href="/interviews" className={more}>All stories <ArrowRight size={18} /></Link>
        </div>
        <ul className="grid md:grid-cols-3 gap-6">
          {STORIES.map((s) => (
            <li key={s.id}>
              <Link href={`/interviews/${s.id}`} className="group h-full flex flex-col bg-white rounded-3xl border border-slate-200 p-8 2xl:p-10 hover:border-[#f97316]/40 hover:shadow-lg transition-all">
                <span className="flex items-center gap-5">
                  <span className="h-24 w-24 shrink-0 rounded-full bg-orange-100 ring-4 ring-orange-50 overflow-hidden">
                    <img src={`/assets/images/featured/thumb/${s.image}.webp`} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </span>
                  <span>
                    <span className="block text-lg font-bold tracking-tight text-slate-900">{s.name}</span>
                    <span className="block text-[15px] font-medium text-slate-500 mt-0.5">{s.role}</span>
                  </span>
                </span>
                <span className="flex-1 block text-xl 2xl:text-2xl font-semibold tracking-tight text-slate-800 leading-snug mt-8">&ldquo;{s.quote}&rdquo;</span>
                <span className="inline-flex items-center gap-2 text-[15px] font-bold text-[#f97316] mt-8">Read the story <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const GIVE = [
  { icon: GraduationCap, title: "Guide a student", text: "Answer a question about your field, review a CV or share how you got your first job.", action: "Find students", href: "/dashboard/directory" },
  { icon: Briefcase, title: "Hire from UIU", text: "Post your team's openings and get applications from people who know the same campus.", action: "Post a job", href: "/dashboard/jobs" },
  { icon: Mic, title: "Speak or host", text: "Offer a talk, a workshop or a company visit, and share your experience with students.", action: "Join to get started", href: "/register" },
];

export function GiveBack() {
  return (
    <section className="bg-white py-24">
      <div className="page-width">
        <h2 className={heading}>Give something back</h2>
        <p className={lead}>A short message from you can change where a student ends up.</p>
        <ul className="grid md:grid-cols-3 gap-10 xl:gap-16 mt-14">
          {GIVE.map(({ icon: Icon, title, text, action, href }) => (
            <li key={title} className="border-t-2 border-[#f97316] pt-7 flex flex-col">
              <Icon size={26} className="text-[#0f172a]" />
              <h3 className="text-2xl font-bold tracking-tight text-slate-900 mt-5">{title}</h3>
              <p className="text-base font-medium text-slate-500 leading-relaxed mt-3 mb-6 flex-1">{text}</p>
              <Link href={href} className={more}>{action} <ArrowRight size={18} /></Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Departments() {
  return (
    <section className="bg-[linear-gradient(to_bottom,#fff,#f4f6fa_22%,#f4f6fa_78%,#fff)] py-28">
      <div className="page-width grid lg:grid-cols-[2fr_3fr] gap-12 xl:gap-20 items-start">
        <div>
          <h2 className={heading}>Find your department</h2>
          <p className={lead}>Go straight to the people who sat in the same classes.</p>
        </div>
        <ul className="flex flex-wrap gap-3">
          {DEPARTMENTS.map((d) => (
            <li key={d.value}>
              <Link href={`/dashboard/directory?dept=${encodeURIComponent(d.value)}`} className="inline-flex h-14 px-6 items-center rounded-2xl bg-white border border-slate-200 text-base font-semibold text-slate-700 hover:bg-[#0f172a] hover:border-[#0f172a] hover:text-white transition-colors">{d.label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const QUESTIONS = [
  { q: "Is this an official UIU website?", a: "No. LinkedUIU belongs to UIU students and is led by them. The university does not own or run it. For official information, use uiu.ac.bd." },
  { q: "Who can join?", a: "Anyone who studied at United International University, and current students. You need a UIU email address, ending in uiu.ac.bd." },
  { q: "Does it cost anything?", a: "No. Joining, messaging, applying for jobs and registering for events are free." },
  { q: "How do I get verified?", a: "Sign up as an alumnus and the student team will check your details against your student ID. You need to be verified before you can post jobs." },
  { q: "Who can see my information?", a: "Only signed-in members can see your profile. Your email, phone number and student ID are not shown to other members." },
  { q: "Can I delete my account?", a: "Yes. Open your profile, choose the menu, then Delete Account. Your profile, messages, applications and files are removed." },
  { q: "I graduated years ago and forgot my student ID. What do I do?", a: "Ask the university. You can find how to reach its offices on the contact page of uiu.ac.bd." },
];

export function Questions() {
  return (
    <section className="bg-white py-24">
      <div className="page-width grid lg:grid-cols-[2fr_3fr] gap-12 xl:gap-20">
        <div>
          <h2 className={heading}>Questions</h2>
          {CONTACT_EMAIL && <p className={lead}>Something else? Write to <a href={`mailto:${CONTACT_EMAIL}`} className="font-bold text-[#f97316] hover:underline">{CONTACT_EMAIL}</a>.</p>}
        </div>
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {QUESTIONS.map(({ q, a }) => (
            <details key={q} className="group">
              <summary className="flex items-center justify-between gap-6 py-6 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-lg font-bold text-slate-900 hover:text-[#f97316] transition-colors">
                {q} <Plus size={20} className="shrink-0 text-[#f97316] group-open:rotate-45 transition-transform" />
              </summary>
              <p className="pb-7 pr-10 text-base font-medium text-slate-600 leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
