"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Briefcase, Calendar, ChevronRight, Loader2, LogIn, Search, User, UserPlus, Users, X, type LucideIcon } from "lucide-react";
import { searchAll } from "@/lib/api";
import { useDebounced } from "@/lib/hooks";
import { useGlobalStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface Item { id: string; title: string; detail: string; href: string; icon: LucideIcon; initial?: string }
interface Group { name: string; items: Item[] }

const SHORTCUTS: Group[] = [{
  name: "Go to",
  items: [
    { id: "people", title: "Alumni directory", detail: "Find people by department, batch or company", href: "/dashboard/directory", icon: Users },
    { id: "jobs", title: "Jobs", detail: "Browse openings from verified alumni", href: "/dashboard/jobs", icon: Briefcase },
    { id: "events", title: "Events", detail: "See what is coming up", href: "/dashboard/events", icon: Calendar },
    { id: "me", title: "My profile", detail: "View and edit your details", href: "/dashboard/profile/self", icon: User },
  ],
}];
const SIGNED_OUT: Group[] = [{
  name: "Sign in to search people, jobs and events",
  items: [
    { id: "login", title: "Sign in", detail: "Use your LinkedUIU account", href: "/login", icon: LogIn },
    { id: "register", title: "Create an account", detail: "For UIU alumni and students", href: "/register", icon: UserPlus },
  ],
}];

export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { currentUser } = useGlobalStore();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const text = query.trim();
  const q = useDebounced(text);
  const { data, error } = useSWR(currentUser && q.length > 1 ? ["search", q] : null, () => searchAll(q), { revalidateOnFocus: false });
  const isWaiting = !error && (q !== text || !data);

  // The browser's own modal: it holds keyboard focus inside and sits above everything else.
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  let groups: Group[] = SHORTCUTS;
  if (!currentUser) groups = SIGNED_OUT;
  else if (text.length > 1) {
    groups = isWaiting || !data ? [] : [
      { name: "People", items: data.alumni.map((p) => ({ id: p.id, title: p.name, detail: [p.job, p.company].filter(Boolean).join(" at ") || [p.dept, p.batch].filter(Boolean).join(" · "), href: `/dashboard/profile/${p.id}`, icon: User, initial: p.name.charAt(0) })) },
      { name: "Jobs", items: data.jobs.map((j) => ({ id: j.id, title: j.title, detail: `${j.company} · ${j.type}`, href: `/dashboard/jobs?q=${encodeURIComponent(j.title)}`, icon: Briefcase })) },
      { name: "Events", items: data.events.map((e) => ({ id: e.id, title: e.title, detail: `${e.day} ${e.month} · ${e.location}`, href: `/dashboard/events?q=${encodeURIComponent(e.title)}`, icon: Calendar })) },
    ].filter((g) => g.items.length);
  }
  const items = groups.flatMap((g) => g.items);

  const open = (item?: Item) => {
    if (!item) return;
    onClose();
    router.push(item.href);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      open(items[active]);
    } else if (items.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      const next = (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      setActive(next);
      list.current?.querySelectorAll("[role=option]")[next]?.scrollIntoView({ block: "nearest" });
    }
  };

  let message = "";
  if (currentUser && !items.length) {
    message = error ? "Search is not available right now. Please try again." : isWaiting ? "" : `No results for “${text}”. Check the spelling or try fewer words.`;
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Search"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === dialog.current) onClose(); }}
      className="m-0 mx-auto mt-0 sm:mt-[12vh] w-full max-w-full sm:max-w-2xl h-dvh sm:h-auto max-h-dvh sm:max-h-[72vh] p-0 bg-white sm:rounded-3xl shadow-2xl overflow-hidden backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col h-full sm:max-h-[72vh]">
        <div className="flex items-center gap-3 px-5 sm:px-6 h-[72px] shrink-0 border-b border-slate-100">
          {currentUser && text.length > 1 && isWaiting ? <Loader2 size={22} className="shrink-0 text-[#f97316] animate-spin" /> : <Search size={22} className="shrink-0 text-[#f97316]" />}
          <input
            autoFocus
            value={query}
            maxLength={60}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={handleKey}
            placeholder="Search people, jobs and events"
            aria-label="Search people, jobs and events"
            role="combobox"
            aria-expanded={items.length > 0}
            aria-controls="search-results"
            aria-activedescendant={items[active] && `search-${items[active].id}`}
            className="flex-1 min-w-0 h-full bg-transparent text-lg font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-medium outline-none"
          />
          <button onClick={onClose} aria-label="Close search" className="shrink-0 h-9 w-9 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200 hover:text-slate-900 transition-colors"><X size={18} /></button>
        </div>

        <div ref={list} id="search-results" role="listbox" aria-label="Results" className="flex-1 overflow-y-auto p-3 min-h-[120px]">
          {groups.map((group) => (
            <div key={group.name} role="group" aria-label={group.name} className="mb-2 last:mb-0">
              <p className="px-3 pt-3 pb-2 text-xs font-bold text-slate-500">{group.name}</p>
              {group.items.map((item) => {
                const isActive = items[active] === item;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    id={`search-${item.id}`}
                    role="option"
                    aria-selected={isActive}
                    tabIndex={-1}
                    onMouseMove={() => setActive(items.indexOf(item))}
                    onClick={() => open(item)}
                    className={cn("w-full flex items-center gap-4 p-3 rounded-2xl text-left transition-colors", isActive && "bg-orange-50")}
                  >
                    <span className={cn("h-11 w-11 shrink-0 rounded-xl flex items-center justify-center font-black transition-colors", isActive ? "bg-[#f97316] text-white" : "bg-slate-100 text-slate-500")}>
                      {item.initial ?? <Icon size={18} />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[15px] font-bold text-slate-900 truncate">{item.title}</span>
                      <span className="block text-sm font-medium text-slate-500 truncate">{item.detail}</span>
                    </span>
                    <ChevronRight size={18} className={cn("shrink-0 text-[#f97316] transition-opacity", isActive ? "opacity-100" : "opacity-0")} />
                  </button>
                );
              })}
            </div>
          ))}
          {message && <p role="status" className="px-6 py-14 text-center text-sm font-medium text-slate-500">{message}</p>}
        </div>

        <div className="hidden sm:flex items-center gap-5 px-6 h-12 shrink-0 border-t border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
          {[["↑ ↓", "to move"], ["Enter", "to open"], ["Esc", "to close"]].map(([key, label]) => (
            <span key={key} className="flex items-center gap-2"><kbd className="px-1.5 py-0.5 rounded-md bg-white border border-slate-200 font-sans font-bold text-slate-600">{key}</kbd> {label}</span>
          ))}
        </div>
      </div>
    </dialog>
  );
}
