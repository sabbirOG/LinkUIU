"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { BookOpen, Check, ChevronDown } from "lucide-react";
import { DEPARTMENTS, SCHOOLS } from "@/lib/departments";
import { cn } from "@/lib/utils";

/** Department list grouped by school. Works with the mouse, touch and keyboard, including typing a name. */
export default function DepartmentSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const chosen = DEPARTMENTS.find((d) => d.value === value);

  useEffect(() => {
    if (open) list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const show = () => { setActive(Math.max(0, DEPARTMENTS.findIndex((d) => d.value === value))); setOpen(true); };
  const choose = (index: number) => { onChange(DEPARTMENTS[index].value); setOpen(false); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const last = DEPARTMENTS.length - 1;
    if (e.key === "Tab") return setOpen(false);
    if (e.key === "Escape") { if (open) { e.preventDefault(); setOpen(false); } return; }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return open ? choose(active) : show(); }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      if (!open) return show();
      return setActive({ ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last }[e.key] ?? active);
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = e.timeStamp;
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : "") + e.key.toLowerCase(), at: now };
      const match = DEPARTMENTS.findIndex((d) => d.name.toLowerCase().startsWith(typed.current.text) || d.value.toLowerCase().startsWith(typed.current.text));
      if (match >= 0) { setOpen(true); setActive(match); }
    }
  };

  return (
    <div className="space-y-2">
      <span id={`${id}-label`} className="block text-sm font-bold text-slate-700">Department</span>
      <div className="relative">
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={`${id}-list`}
          aria-labelledby={`${id}-label ${id}-value`}
          aria-activedescendant={open ? `${id}-${active}` : undefined}
          onClick={() => (open ? setOpen(false) : show())}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(false)}
          className={cn("w-full h-14 rounded-2xl border pl-4 pr-4 flex items-center gap-4 text-left text-[15px] font-medium outline-none transition-all focus:border-[#f97316] focus:ring-4 focus:ring-[#f97316]/10", open ? "bg-white border-[#f97316]" : "bg-slate-50 border-slate-200")}
        >
          <BookOpen size={18} className={cn("shrink-0", open ? "text-[#f97316]" : "text-slate-400")} />
          <span id={`${id}-value`} className={cn("flex-1 truncate", chosen ? "text-slate-900" : "text-slate-400")}>{chosen ? chosen.name : "Choose your department"}</span>
          {chosen && <span className="shrink-0 text-sm font-semibold text-slate-500">{chosen.degree}</span>}
          <ChevronDown size={16} className={cn("shrink-0 text-slate-400 transition-transform", open && "rotate-180")} />
        </button>
        {open && (
          // Keeps focus on the button, so a click on the list or its scrollbar does not close it.
          <div ref={list} id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} onMouseDown={(e) => e.preventDefault()} className="absolute z-50 top-full inset-x-0 mt-2 max-h-80 overflow-y-auto overscroll-contain bg-white border border-slate-200 rounded-2xl shadow-xl pb-2">
            {SCHOOLS.map((school) => (
              <div key={school.name} role="group" aria-label={school.name}>
                <p aria-hidden className="sticky top-0 bg-slate-50 border-y border-slate-100 px-5 py-2.5 text-[13px] font-bold text-[#0f172a]">{school.name}</p>
                {school.departments.map((d) => {
                  const index = DEPARTMENTS.indexOf(d);
                  return (
                    <div
                      key={d.value}
                      id={`${id}-${index}`}
                      data-index={index}
                      role="option"
                      aria-selected={d.value === value}
                      onClick={() => choose(index)}
                      onMouseMove={() => setActive(index)}
                      className={cn("scroll-mt-12 px-5 py-3 flex items-center gap-3 cursor-pointer text-[15px]", index === active && "bg-orange-50", d.value === value ? "font-bold text-[#c2410c]" : "font-medium text-slate-700")}
                    >
                      <span className="flex-1">{d.name}</span>
                      <span className="shrink-0 text-sm font-semibold text-slate-500">{d.degree}</span>
                      <Check size={16} className={cn("shrink-0 text-[#f97316]", d.value !== value && "invisible")} />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
