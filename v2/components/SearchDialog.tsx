"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Search, X } from "lucide-react";
import { searchAll } from "@/lib/api";
import { useDebounced } from "@/lib/hooks";
import { useGlobalStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface Item { id: string; title: string; detail: string; href: string }
interface Group { name: string; items: Item[] }

const PAGES: Group[] = [{
  name: "Frequently visited",
  items: [
    { id: "people", title: "Alumni directory", detail: "People by department, batch or company", href: "/dashboard/directory" },
    { id: "jobs", title: "Jobs", detail: "Openings posted by verified alumni", href: "/dashboard/jobs" },
    { id: "events", title: "Events", detail: "Reunions, talks and workshops", href: "/dashboard/events" },
    { id: "stories", title: "Alumni stories", detail: "Graduates on their work and time at UIU", href: "/interviews" },
  ],
}];

export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { currentUser } = useGlobalStore();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  // Nothing is selected until the member uses the arrow keys; Enter then opens the first result.
  const [active, setActive] = useState(-1);

  const text = query.trim();
  const q = useDebounced(text);
  const { data, error } = useSWR(currentUser && q.length > 1 ? ["search", q] : null, () => searchAll(q), { revalidateOnFocus: false });
  const isSearch = Boolean(currentUser) && text.length > 1;
  const isWaiting = isSearch && !error && (q !== text || !data);

  // The browser's own modal: it holds keyboard focus inside and sits above everything else.
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    // showModal focuses the first control, which is Close; the search box is what people came for.
    el?.querySelector<HTMLElement>("[data-first]")?.focus();
    return () => el?.close();
  }, []);

  let groups: Group[] = currentUser ? PAGES : [];
  if (isSearch) {
    groups = isWaiting || !data ? [] : [
      { name: "People", items: data.alumni.map((p) => ({ id: p.id, title: p.name, detail: [p.job, p.company].filter(Boolean).join(", ") || [p.dept, p.batch && `Batch ${p.batch}`].filter(Boolean).join(", "), href: `/dashboard/profile/${p.id}` })) },
      { name: "Jobs", items: data.jobs.map((j) => ({ id: j.id, title: j.title, detail: `${j.company}, ${j.type}`, href: `/dashboard/jobs?q=${encodeURIComponent(j.title)}` })) },
      { name: "Events", items: data.events.map((e) => ({ id: e.id, title: e.title, detail: `${e.day} ${e.month}, ${e.location}`, href: `/dashboard/events?q=${encodeURIComponent(e.title)}` })) },
    ].filter((g) => g.items.length);
  }
  const items = groups.flatMap((g) => g.items);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return go("/login");
    const item = items[active] ?? (isSearch ? items[0] : undefined);
    if (item) go(item.href);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (!items.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const next = e.key === "ArrowDown" ? (active + 1) % items.length : (active <= 0 ? items.length : active) - 1;
    setActive(next);
    list.current?.querySelectorAll("[role=option]")[next]?.scrollIntoView({ block: "nearest" });
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="search-title"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === dialog.current) onClose(); }}
      className="m-0 w-full max-w-full h-dvh sm:h-fit max-h-dvh sm:max-h-[85vh] p-0 bg-white text-slate-900 border-t-4 border-[#f97316] shadow-xl overflow-y-auto backdrop:bg-slate-900/60"
    >
      <div className="page-width py-8 sm:py-12">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between gap-6">
            <h2 id="search-title" className="text-2xl sm:text-3xl font-bold tracking-tight">Search LinkedUIU</h2>
            <button onClick={onClose} className="inline-flex items-center gap-2 text-base font-semibold text-slate-600 hover:text-slate-900 hover:underline underline-offset-4"><X size={20} /> Close</button>
          </div>

          {currentUser ? (
            <form onSubmit={handleSubmit} role="search" className="mt-6 flex">
              <input
                data-first
                value={query}
                maxLength={60}
                onChange={(e) => { setQuery(e.target.value); setActive(-1); }}
                onKeyDown={handleKey}
                placeholder="Name, company, job or event"
                aria-label="Search people, jobs and events"
                role="combobox"
                aria-expanded={items.length > 0}
                aria-controls="search-results"
                aria-activedescendant={items[active] && `search-${items[active].id}`}
                className="flex-1 min-w-0 h-14 px-5 border border-r-0 border-slate-400 text-lg placeholder:text-slate-500 outline-none focus:border-[#0f172a] focus:shadow-[inset_0_0_0_1px_#0f172a]"
              />
              <button aria-label="Search" className="h-14 px-5 sm:px-8 bg-[#0f172a] hover:bg-[#1e293b] text-white text-base font-semibold inline-flex items-center gap-2 transition-colors"><Search size={18} /> <span className="hidden sm:inline">Search</span></button>
            </form>
          ) : (
            <div className="mt-5">
              <p className="text-lg text-slate-700 leading-relaxed max-w-2xl">The directory, jobs and events are open to members only. Please sign in with your UIU email address to search them.</p>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4 mt-7">
                <button data-first onClick={() => go("/login")} className="h-12 px-8 bg-[#0f172a] hover:bg-[#1e293b] text-white text-base font-semibold transition-colors">Sign in</button>
                <button onClick={() => go("/register")} className="text-base font-semibold text-[#c2410c] hover:underline underline-offset-4">Create an account</button>
                <button onClick={() => go("/interviews")} className="text-base font-semibold text-[#c2410c] hover:underline underline-offset-4">Read alumni stories</button>
              </div>
            </div>
          )}

          <div ref={list} id="search-results" role="listbox" aria-label="Results" className={cn(currentUser && "mt-8")}>
            {groups.map((group) => (
              <div key={group.name} role="group" aria-label={group.name} className="mb-8 last:mb-0">
                <h3 className="text-base font-bold text-slate-500 pb-3 border-b border-slate-300">{group.name}</h3>
                {group.items.map((item) => {
                  const isActive = items[active] === item;
                  return (
                    <button
                      key={item.id}
                      id={`search-${item.id}`}
                      role="option"
                      aria-selected={isActive}
                      tabIndex={-1}
                      onClick={() => go(item.href)}
                      className={cn("group w-full grid sm:grid-cols-[2fr_3fr] gap-x-8 gap-y-0.5 py-4 px-1 text-left border-b border-slate-200", isActive && "bg-slate-100")}
                    >
                      <span className={cn("text-lg font-semibold text-[#0f172a] group-hover:underline underline-offset-4", isActive && "underline")}>{item.title}</span>
                      <span className="text-base text-slate-600 sm:pt-0.5">{item.detail}</span>
                    </button>
                  );
                })}
              </div>
            ))}
            {isSearch && !items.length && (
              <p role="status" className="text-lg text-slate-700">
                {error ? "Search is not available at the moment. Please try again later." : isWaiting ? "Searching…" : `No results were found for “${text}”. Please check the spelling or use fewer words.`}
              </p>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
