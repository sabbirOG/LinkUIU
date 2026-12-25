"use client";

import React, { useState } from "react";
import LoadMore from "@/components/LoadMore";
import { deleteEvent, getAdminEvents, saveEvent, type EventInput } from "@/lib/admin";
import { usePaged } from "@/lib/hooks";
import { useGlobalStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { card, danger, field, label, ListState, pill, plain, primary } from "./ui";

const EMPTY: EventInput = { title: "", description: "", event_date: "", time: "", location: "", category: "" };
const FIELDS: { key: keyof EventInput; name: string; max: number; type?: string; required?: boolean; hint?: string }[] = [
  { key: "title", name: "Title", max: 150, required: true },
  { key: "category", name: "Category", max: 60, hint: "Reunion, Workshop, Career..." },
  { key: "event_date", name: "Date", max: 10, type: "date", required: true },
  { key: "time", name: "Time", max: 60, hint: "5:00 PM" },
  { key: "location", name: "Location", max: 150, hint: "UIU Auditorium" },
];

export default function Events({ onChange }: { onChange: () => void }) {
  const { attempt, notify } = useGlobalStore();
  const list = usePaged(["admin-events"], getAdminEvents);
  const [editing, setEditing] = useState<{ id?: string; values: EventInput } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setIsSaving(true);
    const values = Object.fromEntries(Object.entries(editing.values).map(([k, v]) => [k, v.trim()])) as unknown as EventInput;
    if (await attempt(() => saveEvent(values, editing.id))) {
      setEditing(null);
      notify("Event saved.");
      list.refresh();
      onChange();
    }
    setIsSaving(false);
  };

  const remove = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}"? Everyone's registration is deleted with it. This cannot be undone.`)) return;
    if (await attempt(() => deleteEvent(id))) {
      list.patch((items) => items.filter((x) => x.id !== id));
      onChange();
    }
  };

  return (
    <div className="space-y-4">
      {editing ? (
        <form onSubmit={save} className={cn(card, "space-y-4")}>
          <h2 className="text-lg font-black text-slate-900 tracking-tight">{editing.id ? "Edit Event" : "New Event"}</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {FIELDS.map((f) => (
              <label key={f.key} className="block space-y-1.5">
                <span className={label}>{f.name}</span>
                <input
                  type={f.type ?? "text"} required={f.required} maxLength={f.max} placeholder={f.hint} value={editing.values[f.key]}
                  onChange={(e) => setEditing({ ...editing, values: { ...editing.values, [f.key]: e.target.value } })} className={field}
                />
              </label>
            ))}
          </div>
          <label className="block space-y-1.5">
            <span className={label}>Description</span>
            <textarea rows={4} maxLength={5000} value={editing.values.description} onChange={(e) => setEditing({ ...editing, values: { ...editing.values, description: e.target.value } })} className={field} />
          </label>
          <div className="flex gap-2">
            <button disabled={isSaving} className={primary}>{isSaving ? "Saving..." : "Save Event"}</button>
            <button type="button" onClick={() => setEditing(null)} className={plain}>Cancel</button>
          </div>
        </form>
      ) : (
        <button onClick={() => setEditing({ values: EMPTY })} className={primary}>New Event</button>
      )}

      {list.items.length === 0 && <ListState loading={list.isLoading} error={list.error} empty="No events yet." />}
      {list.items.map((e) => (
        <div key={e.id} className={cn(card, "flex flex-col sm:flex-row sm:items-center justify-between gap-4")}>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-black text-slate-900">{e.title}</p>
              <span className={cn(pill, e.status === "upcoming" ? "bg-green-50 border-green-100 text-green-600" : "bg-slate-50 border-slate-100 text-slate-400")}>{e.status}</span>
            </div>
            <p className="text-xs font-medium text-slate-500 mt-1">{[e.date, e.time, e.location, `${e.attendees} registered`].join(" · ")}</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => {
                const text = (v: string) => (v === "TBA" ? "" : v);
                setEditing({ id: e.id, values: { title: e.title, description: e.desc, event_date: e.date, time: text(e.time), location: text(e.location), category: e.category } });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={plain}
            >
              Edit
            </button>
            <button onClick={() => remove(e.id, e.title)} className={danger}>Delete</button>
          </div>
        </div>
      ))}
      <LoadMore show={list.hasMore} loading={list.isLoadingMore} onClick={list.loadMore} />
    </div>
  );
}
