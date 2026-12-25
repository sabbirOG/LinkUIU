"use client";

import React, { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Flag, Loader2, Send } from "lucide-react";
import ReportButton from "./ReportButton";
import { addComment, getComments } from "@/lib/api";
import { useGlobalStore } from "@/lib/store";
import { formatRelativeTime } from "@/lib/utils";

export default function PostComments({ postId, onAdded }: { postId: string; onAdded: () => void }) {
  const { currentUser, attempt } = useGlobalStore();
  const { data: comments, error, mutate } = useSWR(["comments", postId], () => getComments(postId));
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !currentUser || isSending) return;
    setIsSending(true);
    await attempt(async () => {
      const comment = await addComment(currentUser.id, postId, text);
      mutate((list) => [...(list ?? []), comment], { revalidate: false });
      setText("");
      onAdded();
    });
    setIsSending(false);
  };

  return (
    <div className="mt-5 pt-5 border-t border-slate-50 space-y-4">
      {!comments && !error && <Loader2 size={16} className="animate-spin text-[#f97316]" />}
      {error && <p className="text-xs font-medium text-slate-400">Comments could not be loaded.</p>}
      {comments?.map((c) => (
        <div key={c.id} className="bg-slate-50 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
            <Link href={`/dashboard/profile/${c.author?.id}`} className="text-slate-900 hover:text-[#f97316] transition-colors">{c.author?.name}</Link>
            <span className="opacity-30">•</span>
            <span>{formatRelativeTime(c.createdAt)}</span>
            {c.author?.id !== currentUser?.id && <ReportButton type="comment" id={c.id} className="ml-auto text-slate-300 hover:text-slate-900"><Flag size={12} /></ReportButton>}
          </div>
          <p className="text-sm font-medium text-slate-700 mt-1 whitespace-pre-wrap break-words">{c.content}</p>
        </div>
      ))}
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
          placeholder="Write a comment..."
          aria-label="Write a comment"
          className="flex-1 min-w-0 bg-slate-50 border border-transparent focus:bg-white focus:border-[#f97316]/20 focus:ring-4 focus:ring-[#f97316]/5 rounded-xl px-4 py-3 text-sm font-medium transition-all outline-none"
        />
        <button
          disabled={!text.trim() || isSending}
          aria-label="Send comment"
          className="h-11 w-11 shrink-0 bg-slate-900 text-white rounded-xl flex items-center justify-center hover:bg-[#f97316] transition-all disabled:opacity-50"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}
