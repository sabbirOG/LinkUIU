import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import ShareStory from "@/components/ShareStory";
import { STORIES } from "@/lib/stories";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => STORIES.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const story = STORIES.find((s) => s.id === id);
  return { title: `${story?.title} | LinkedUIU`, description: story?.intro };
}

export default async function StoryPage({ params }: Props) {
  const { id } = await params;
  const story = STORIES.find((s) => s.id === id);
  if (!story) notFound();

  return (
    <div className="bg-white min-h-screen">
      <Navbar />
      <header className="bg-[#0f172a] text-white border-b-4 border-[#f97316] pt-28 pb-12 lg:pt-32 lg:pb-14">
        <div className="page-width">
          <div className="max-w-6xl mx-auto">
            <nav aria-label="Breadcrumb" className="text-[15px] font-medium text-slate-300">
              <Link href="/" className="hover:text-white hover:underline">Home</Link> <span className="mx-2 text-slate-500">/</span>
              <Link href="/interviews" className="hover:text-white hover:underline">Alumni Stories</Link>
            </nav>
            <h1 className="text-3xl sm:text-[42px] font-bold tracking-tight leading-[1.2] mt-6 max-w-4xl">{story.title}</h1>
            <p className="text-base font-medium text-slate-300 mt-5">{story.topic} <span className="mx-2 text-slate-500">|</span> <time>{story.date}</time></p>
          </div>
        </div>
      </header>

      <main className="page-width py-14 lg:py-20">
        <article className="max-w-6xl mx-auto grid lg:grid-cols-[300px_1fr] gap-10 lg:gap-16 items-start">
          <aside className="grid grid-cols-[130px_1fr] sm:grid-cols-[200px_1fr] lg:block gap-6 lg:sticky lg:top-28">
            <div className="aspect-[4/5] bg-slate-100 overflow-hidden"><img src={story.image} alt={story.name} className="h-full w-full object-cover" /></div>
            <div className="lg:border-b lg:border-slate-300 lg:py-6">
              <p className="text-xl font-bold text-slate-900">{story.name}</p>
              <p className="text-base text-slate-600 leading-relaxed mt-1">{story.role}</p>
              <p className="text-base text-slate-600">UIU, class of {story.batch}</p>
              <ShareStory title={story.title} path={`/interviews/${story.id}`} />
            </div>
          </aside>

          <div className="max-w-[720px]">
            <p className="text-xl sm:text-[22px] font-medium text-slate-900 leading-[1.65]">{story.intro}</p>
            {story.body.map((block) => {
              if (block.type === "heading") return <h2 key={block.text} className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 mt-12 mb-4">{block.text}</h2>;
              if (block.type === "quote") return <blockquote key={block.text} className="my-10 border-l-4 border-[#f97316] pl-7 text-xl sm:text-2xl font-semibold text-[#0f172a] leading-[1.5]">&ldquo;{block.text}&rdquo;</blockquote>;
              return <p key={block.text} className="text-lg text-slate-800 leading-[1.85] mt-5">{block.text}</p>;
            })}
          </div>
        </article>

        <section className="max-w-6xl mx-auto border-t border-slate-300 mt-20 pt-12">
          <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">More alumni stories</h2>
          <ul className="grid md:grid-cols-2 gap-10 mt-8">
            {STORIES.filter((s) => s.id !== story.id).map((s) => (
              <li key={s.id} className="grid grid-cols-[112px_1fr] gap-6 items-start">
                <span className="aspect-[4/5] bg-slate-100 overflow-hidden"><img src={s.image} alt="" loading="lazy" className="h-full w-full object-cover" /></span>
                <span>
                  <Link href={`/interviews/${s.id}`} className="text-lg font-bold text-slate-900 leading-snug hover:text-[#c2410c] hover:underline underline-offset-4">{s.title}</Link>
                  <span className="block text-base text-slate-600 mt-2">{s.name}, {s.role}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
}
