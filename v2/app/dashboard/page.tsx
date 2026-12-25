"use client";

import React, { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import {
  Users, Briefcase, ShieldCheck, Target, TrendingUp, Clock, MessageSquare, Share2, Calendar, Trash2, Loader2, MapPin, Bookmark,
} from "lucide-react";
import LoadMore from "@/components/LoadMore";
import ReportButton from "@/components/ReportButton";
import PostComments from "@/components/PostComments";
import { createPost, deletePost, getEvents, getJobs, getPosts } from "@/lib/api";
import { rankFeed, type FeedItem } from "@/lib/feed";
import { usePaged } from "@/lib/hooks";
import { useGlobalStore } from "@/lib/store";
import { cn, formatRelativeTime, shareLink } from "@/lib/utils";

const PAGES = { post: "/dashboard", job: "/dashboard/jobs", event: "/dashboard/events" };

export default function DashboardHome() {
  const { currentUser, isSaved, toggleSaved, notify, attempt } = useGlobalStore();
  const me = currentUser?.id;
  const [postContent, setPostContent] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [openComments, setOpenComments] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const posts = usePaged(me ? ["posts"] : null, getPosts);
  const { data: jobs = [] } = useSWR(me ? "feed-jobs" : null, () => getJobs({ q: "", types: [] }, 0));
  const { data: events = [] } = useSWR(me ? "feed-events" : null, () => getEvents({ q: "", tab: "upcoming" }, 0));
  const activityFeed = rankFeed(posts.items, jobs, events, currentUser?.dept ?? "", now);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postContent.trim() || !me || isPosting) return;
    setIsPosting(true);
    await attempt(async () => {
      await createPost(me, postContent);
      setPostContent("");
      await posts.refresh();
    });
    setIsPosting(false);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    if (await attempt(() => deletePost(id))) posts.patch((items) => items.filter((p) => p.id !== id));
  };

  const handleShare = async (entry: FeedItem) => {
    const title = entry.type === "post" ? "LinkedUIU" : entry.item.title;
    const path = entry.type === "post" && entry.author ? `/dashboard/profile/${entry.author.id}` : PAGES[entry.type];
    await attempt(async () => { if (await shareLink(title, path)) notify("Link copied!"); });
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-slate-100 border-t-[#f97316] rounded-full animate-spin mb-4" />
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Initialising Session</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 animate-in fade-in duration-700">
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-10">
        
        {/* LEFT COLUMN: Profile Summary (Desktop Only) */}
        <aside className="lg:w-[280px] flex-shrink-0 space-y-6 hidden lg:block">
           <div className="bg-white border border-slate-200/60 rounded-2xl overflow-hidden shadow-sm">
              <div className="h-20 bg-slate-100/80 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px]"></div>
              <div className="px-6 pb-6 -mt-10 relative">
                 <div className="h-20 w-20 bg-white rounded-2xl p-1.5 shadow-md mx-auto border border-slate-100">
                    <div className="h-full w-full bg-slate-50 rounded-xl flex items-center justify-center text-2xl font-bold text-slate-300">
                       {currentUser.name.charAt(0)}
                    </div>
                 </div>
                 <div className="mt-4 text-center">
                    <h2 className="font-bold text-lg text-slate-900 tracking-tight">{currentUser.name}</h2>
                    <p className="text-xs font-semibold text-[#f97316] uppercase tracking-widest mt-1">{currentUser.job}</p>
                 </div>
                 
                 <div className="mt-6 pt-6 border-t border-slate-100 space-y-4">
                    <div className="flex justify-between items-center text-[11px]">
                       <span className="font-bold text-slate-400 uppercase tracking-wider">Network</span>
                       <span className="font-black text-slate-900">{currentUser.connectionsCount}</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                       <span className="font-bold text-slate-400 uppercase tracking-wider">Identity</span>
                       <span className={cn("flex items-center gap-1 font-black", currentUser.verified ? "text-green-600" : "text-slate-400")}>
                          <ShieldCheck size={12} /> {currentUser.verified ? "Verified" : "Unverified"}
                       </span>
                    </div>
                 </div>
              </div>
              <Link href="/dashboard/profile/self" className="flex items-center justify-center py-4 bg-slate-50 hover:bg-slate-100 border-t border-slate-100 text-[10px] font-black text-slate-500 hover:text-slate-900 transition-all uppercase tracking-[0.15em]">
                 View Portal
              </Link>
           </div>

           <div className="bg-orange-50/50 border border-orange-100/50 p-5 rounded-2xl">
              <h4 className="text-[10px] font-black text-[#f97316] uppercase tracking-widest mb-2 flex items-center gap-2">
                <Target size={14}/> Mission Status
              </h4>
              <p className="text-[11px] font-medium text-slate-600 leading-relaxed">
                Your institutional footprint is <span className="text-slate-900 font-bold">{currentUser.connectionsCount >= 10 ? "Strong" : "Growing"}</span>.{" "}
                Keep engaging to unlock premium networking opportunities.
              </p>
           </div>
        </aside>

        {/* MAIN FEED */}
        <div className="flex-1 max-w-2xl mx-auto w-full space-y-4 sm:space-y-6">
           
           {/* Mobile Quick Stats (Mobile Only) */}
           <div className="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
              <div className="flex-shrink-0 bg-white border border-slate-200 px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-3">
                 <div className="h-8 w-8 bg-orange-50 text-[#f97316] rounded-lg flex items-center justify-center"><Users size={16} /></div>
                 <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">Network</p>
                    <p className="text-xs font-bold text-slate-900">{currentUser.connectionsCount}</p>
                 </div>
              </div>
              <div className="flex-shrink-0 bg-white border border-slate-200 px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-3">
                 <div className="h-8 w-8 bg-blue-50 text-blue-500 rounded-lg flex items-center justify-center"><Briefcase size={16} /></div>
                 <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">Jobs</p>
                    <p className="text-xs font-bold text-slate-900">{jobs.length}{jobs.length === 20 ? "+" : ""} Recent</p>
                 </div>
              </div>
              <div className="flex-shrink-0 bg-white border border-slate-200 px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-3">
                 <div className="h-8 w-8 bg-green-50 text-green-500 rounded-lg flex items-center justify-center"><Calendar size={16} /></div>
                 <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">Events</p>
                    <p className="text-xs font-bold text-slate-900">{events.length}{events.length === 20 ? "+" : ""} Upcoming</p>
                 </div>
              </div>
           </div>

           {/* Post Input - Optimized Touch Targets */}
           <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-sm">
              <form onSubmit={handleCreatePost} className="flex gap-4">
                 <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-slate-50 flex-shrink-0 flex items-center justify-center text-slate-300 font-bold border border-slate-100 hidden sm:flex">
                    {currentUser.name.charAt(0)}
                 </div>
                 <div className="flex-1 space-y-3">
                    <textarea 
                      rows={1}
                      value={postContent}
                      onChange={(e) => setPostContent(e.target.value)}
                      maxLength={5000}
                      placeholder="Share a professional update..." 
                      className="w-full bg-slate-50 border border-transparent focus:bg-white focus:border-[#f97316]/20 focus:ring-4 focus:ring-[#f97316]/5 rounded-xl px-4 py-3.5 text-[15px] font-medium transition-all outline-none resize-none min-h-[52px]"
                    />
                    {postContent.trim() && (
                       <div className="flex justify-end animate-in slide-in-from-top-2 duration-300">
                          <button 
                            disabled={isPosting}
                            className="bg-slate-900 text-white px-6 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-[0.1em] transition-all disabled:opacity-50 hover:bg-[#f97316] active:scale-95 shadow-md shadow-slate-200"
                          >
                             {isPosting ? <Loader2 size={14} className="animate-spin" /> : "Publish Post"}
                          </button>
                       </div>
                    )}
                 </div>
              </form>
           </div>

           {/* Ranked Stream - Professional Card Treatment */}
           <div className="space-y-4 sm:space-y-6">
              {activityFeed.map((entry) => (
                 <div key={entry.feedId} className="group bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 hover:border-[#f97316]/30 transition-all duration-300 shadow-sm hover:shadow-md">
                    <div className="flex justify-between items-start mb-5">
                       <div className="flex items-center gap-3 sm:gap-4">
                          <Link href={entry.author ? `/dashboard/profile/${entry.author.id}` : PAGES[entry.type]} className="h-10 w-10 sm:h-12 sm:w-12 bg-slate-50 rounded-xl flex items-center justify-center font-bold text-slate-300 border border-slate-100 hover:border-[#f97316]/30 transition-all overflow-hidden text-sm sm:text-base">
                             {(entry.author?.name || "UIU").charAt(0)}
                          </Link>
                          <div>
                             <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
                                <Link href={entry.author ? `/dashboard/profile/${entry.author.id}` : PAGES[entry.type]} className="font-bold text-[15px] text-slate-900 hover:text-[#f97316] transition-colors leading-none">{entry.author?.name || "UIU"}</Link>
                                <span className={cn(
                                  "text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border leading-none",
                                  entry.type === 'job' ? 'bg-orange-50 text-[#f97316] border-orange-100' : 
                                  entry.type === 'event' ? 'bg-slate-50 text-slate-500 border-slate-100' : 'bg-slate-50 text-slate-400 border-slate-100'
                                )}>
                                   {entry.type}
                                </span>
                             </div>
                             <div className="flex items-center gap-2 mt-1 text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                <span className="truncate max-w-[120px] sm:max-w-none">{entry.author?.dept || 'Institutional Partner'}</span>
                                <span className="opacity-30">•</span>
                                <span>{formatRelativeTime(entry.createdAt)}</span>
                             </div>
                          </div>
                       </div>
                       {entry.type === "post" && entry.author?.id === me && (
                          <button onClick={() => handleDelete(entry.item.id)} aria-label="Delete post" title="Delete post" className="h-10 w-10 flex items-center justify-center text-slate-300 hover:text-slate-900 transition-colors rounded-full hover:bg-slate-50"><Trash2 size={16} /></button>
                       )}
                       {entry.type !== "event" && entry.author?.id !== me && (
                          <ReportButton type={entry.type} id={entry.item.id} className="h-10 w-10 flex items-center justify-center text-slate-300 hover:text-slate-900 transition-colors rounded-full hover:bg-slate-50" />
                       )}
                    </div>

                    <div className="space-y-4">
                       {entry.type === 'job' && (
                          <div className="p-5 border border-slate-100 rounded-2xl bg-slate-50/50 group/job">
                             <h5 className="text-base sm:text-lg font-bold text-slate-900 mb-1 group-hover/job:text-[#f97316] transition-colors">{entry.item.title} · {entry.item.company}</h5>
                             <div className="flex flex-wrap gap-4 mb-4">
                                <div className="flex items-center gap-1.5 text-[10px] font-black text-[#f97316] uppercase tracking-widest"><TrendingUp size={12} /> {entry.item.salary || "Negotiable"}</div>
                                <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest"><MapPin size={12} /> {entry.item.location || "Not specified"}</div>
                             </div>
                             <p className="text-[13px] sm:text-sm font-medium text-slate-600 leading-relaxed mb-5 line-clamp-3">{entry.item.description}</p>
                             <Link href="/dashboard/jobs" className="inline-flex h-11 w-full sm:w-auto px-8 bg-slate-900 text-white rounded-xl items-center justify-center text-[10px] font-black uppercase tracking-[0.15em] hover:bg-[#f97316] transition-all shadow-lg shadow-slate-200 hover:shadow-[#f97316]/20">Apply Now</Link>
                          </div>
                       )}

                       {entry.type === 'event' && (
                          <div className="p-5 border border-slate-100 rounded-2xl bg-slate-50 flex flex-col sm:flex-row gap-5 sm:items-center">
                             <div className="shrink-0 h-16 w-16 bg-white rounded-xl border border-slate-200 flex flex-col items-center justify-center shadow-sm">
                                <span className="text-[10px] font-black text-[#f97316] uppercase tracking-widest leading-none mb-1.5">{entry.item.month}</span>
                                <span className="text-2xl font-black text-slate-900 leading-none">{entry.item.day}</span>
                             </div>
                             <div className="flex-1">
                                <h5 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">{entry.item.title}</h5>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                   <span className="flex items-center gap-1.5"><Clock size={14} className="text-[#f97316]" /> {entry.item.time}</span>
                                   <span className="flex items-center gap-1.5"><MapPin size={14} className="text-[#f97316]" /> {entry.item.location}</span>
                                </div>
                             </div>
                          </div>
                       )}

                       {entry.type === 'post' && (
                          <div className="relative">
                             <p className="text-[15px] sm:text-base font-medium text-slate-700 leading-relaxed whitespace-pre-wrap break-words pl-5 border-l-4 border-orange-200">
                                {entry.item.content}
                             </p>
                          </div>
                       )}
                    </div>

                    <div className="mt-8 pt-5 border-t border-slate-50 flex items-center justify-between">
                       <div className="flex items-center gap-4 sm:gap-6">
                          <Link href={entry.type === "post" && entry.author ? `/dashboard/profile/${entry.author.id}` : PAGES[entry.type]} className="flex items-center gap-2 text-[10px] font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-[0.1em]">
                             <TrendingUp size={16} /> <span className="hidden sm:inline">Insights</span>
                          </Link>
                          {entry.type === "post" && (
                             <button onClick={() => setOpenComments(openComments === entry.item.id ? null : entry.item.id)} aria-expanded={openComments === entry.item.id} className="flex items-center gap-2 text-[10px] font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-[0.1em]">
                                <MessageSquare size={16} /> {entry.item.commentsCount} <span className="hidden sm:inline">Comments</span>
                             </button>
                          )}
                       </div>
                       <div className="flex gap-2 sm:gap-4">
                          <button onClick={() => toggleSaved(entry.type, entry.item.id)} aria-label="Save" aria-pressed={isSaved(entry.type, entry.item.id)} className={cn("h-10 w-10 flex items-center justify-center text-slate-300 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all", isSaved(entry.type, entry.item.id) && "text-[#f97316]")}><Bookmark size={20} fill={isSaved(entry.type, entry.item.id) ? "currentColor" : "none"} /></button>
                          <button className="h-10 w-10 flex items-center justify-center text-slate-300 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all" onClick={() => handleShare(entry)} aria-label="Share"><Share2 size={20} /></button>
                       </div>
                    </div>
                    {entry.type === "post" && openComments === entry.item.id && (
                       <PostComments
                         postId={entry.item.id}
                         onAdded={() => posts.patch((items) => items.map((p) => (p.id === entry.item.id ? { ...p, commentsCount: p.commentsCount + 1 } : p)))}
                       />
                    )}
                 </div>
              ))}
              {posts.isLoading && <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-[#f97316]" size={28} /></div>}
              {!posts.isLoading && activityFeed.length === 0 && (
                 <div className="py-24 text-center bg-white border border-dashed border-slate-200 rounded-2xl">
                    <p className="text-sm text-slate-400 font-medium">{posts.error ? "The feed could not be loaded. Please try again." : "No updates yet. Be the first to share one."}</p>
                 </div>
              )}
              <LoadMore show={posts.hasMore} loading={posts.isLoadingMore} onClick={posts.loadMore} />
           </div>
        </div>

        {/* RIGHT COLUMN: Trending (Desktop Only) */}
        <aside className="lg:w-[320px] flex-shrink-0 space-y-6 hidden xl:block">
           <div className="bg-white border border-slate-200/60 p-6 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between mb-6">
                 <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Career Insights</h3>
                 <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
              </div>
              <div className="space-y-6">
                 {jobs.slice(0, 3).map(job => (
                    <Link href="/dashboard/jobs" key={job.id} className="group cursor-pointer block">
                       <h5 className="text-sm font-bold text-slate-900 group-hover:text-[#f97316] transition-all leading-snug tracking-tight">{job.title}</h5>
                       <div className="flex items-center justify-between mt-2">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">{job.company}</p>
                          <span className="text-[9px] font-bold text-green-600 bg-green-50 px-1.5 py-0.5 rounded uppercase">Active</span>
                       </div>
                    </Link>
                 ))}
              </div>
              <Link href="/dashboard/jobs" className="mt-8 flex items-center justify-center w-full py-3.5 bg-slate-900 text-[10px] font-black text-white hover:bg-[#f97316] transition-all rounded-xl shadow-lg shadow-slate-200 hover:shadow-orange-200 uppercase tracking-[0.2em]">
                 Enter Career Hub
              </Link>
           </div>

           <div className="px-4 space-y-4">
              <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.3em]">Institutional Protocol v2.0</p>
              <div className="flex gap-5 text-[10px] font-bold text-slate-400 uppercase tracking-[0.1em]">
                 <Link href="/dashboard/terms" className="hover:text-slate-900 transition-colors">Legal</Link>
                 <Link href="/dashboard/privacy" className="hover:text-slate-900 transition-colors">Privacy</Link>
                 <Link href="/dashboard/profile/self" className="hover:text-slate-900 transition-colors">Identity</Link>
              </div>
           </div>
        </aside>

      </div>
    </div>
  );
}
