"use client";

import { Share2 } from "lucide-react";
import { useGlobalStore } from "@/lib/store";
import { shareLink } from "@/lib/utils";

export default function ShareStory({ title, path }: { title: string; path: string }) {
  const { attempt, notify } = useGlobalStore();
  return (
    <button
      onClick={() => attempt(async () => { if (await shareLink(title, path)) notify("Link copied!"); })}
      className="mt-5 inline-flex items-center gap-2 text-base font-semibold text-[#c2410c] hover:underline underline-offset-4"
    >
      <Share2 size={17} /> Share this story
    </button>
  );
}
