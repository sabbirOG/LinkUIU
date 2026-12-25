"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { RealtimeChannel } from "@supabase/supabase-js";
import useSWR from "swr";
import { Send, Search, User, MessageSquare, ShieldCheck, ArrowLeft, Loader2 } from "lucide-react";
import { getConversation, getConversations, getMessages, isUuid, markMessagesRead, MESSAGE_PAGE, openConversation, sendMessage } from "@/lib/api";
import { useGlobalStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import type { Message } from "@/lib/types";
import { cn, formatRelativeTime } from "@/lib/utils";

export default function MessagesPage() {
  return (
    <Suspense>
      <Messages />
    </Suspense>
  );
}

/** Adds messages without duplicates, whichever of the send reply or live update arrives first. */
function merge(current: Message[], incoming: Message[]): Message[] {
  const byId = new Map(current.map((m) => [m.id, m]));
  incoming.forEach((m) => byId.set(m.id, { ...byId.get(m.id), ...m }));
  return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
}

function Messages() {
  const userIdFromUrl = useSearchParams().get("user");
  const { currentUser, notify, attempt } = useGlobalStore();
  const me = currentUser?.id;

  const { data: conversations, error, mutate: refreshConversations } = useSWR(me ? ["conversations", me] : null, () => getConversations(me!));
  const [activeId, setActiveId] = useState<string | null>(null);
  // Messages remember their conversation, so a slow reply can never show under the wrong name.
  const [thread, setThread] = useState<{ id: string; messages: Message[]; hasOlder: boolean } | null>(null);
  const [inputText, setInputText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const lastTypingSent = useRef(0);

  const listed = conversations?.find((c) => c.id === activeId);
  // An older conversation can fall outside the loaded list, so fetch it on its own.
  const { data: unlisted } = useSWR(me && activeId && conversations && !listed ? ["conversation", activeId] : null, () => getConversation(me!, activeId!));
  const activeConvo = listed ?? unlisted;
  const messageStream = thread && thread.id === activeId ? thread.messages : [];
  const lastMessageId = messageStream[messageStream.length - 1]?.id;

  const addMessages = useCallback((id: string, incoming: Message[]) => {
    setThread((prev) => (prev?.id === id ? { ...prev, messages: merge(prev.messages, incoming) } : prev));
  }, []);

  // Opened from someone's profile or card: /dashboard/messages?user=<id>
  useEffect(() => {
    if (!me || !userIdFromUrl) return;
    let stale = false;
    attempt(async () => {
      if (!isUuid(userIdFromUrl)) throw new Error("That member does not exist.");
      const id = await openConversation(userIdFromUrl);
      await refreshConversations();
      if (stale) return;
      setActiveId(id);
      setIsSidebarOpen(false);
    });
    return () => { stale = true; };
  }, [me, userIdFromUrl, attempt, refreshConversations]);

  // Keep the conversation list current while this page is open.
  useEffect(() => {
    if (!me) return;
    const refresh = () => { refreshConversations(); };
    const channel = supabase.channel(`inbox:${me}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "conversations", filter: `user_1_id=eq.${me}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "conversations", filter: `user_2_id=eq.${me}` }, refresh)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [me, refreshConversations]);

  // Load the open conversation and follow it live.
  useEffect(() => {
    if (!activeId || !me) return;
    let stale = false;
    let typingTimer: ReturnType<typeof setTimeout>;

    const load = () => attempt(async () => {
      const latest = await getMessages(activeId);
      if (stale) return;
      setThread((prev) => (prev?.id === activeId
        ? { ...prev, messages: merge(prev.messages, latest) }
        : { id: activeId, messages: latest, hasOlder: latest.length === MESSAGE_PAGE }));
      if (latest.some((m) => m.sender_id !== me && !m.is_read)) markMessagesRead(me, activeId);
    });
    load();

    const filter = `conversation_id=eq.${activeId}`;
    let isLive = false;
    // If live updates are refused or drop out, keep the chat moving by asking now and then.
    const poll = setInterval(() => { if (!isLive && !document.hidden) load(); }, 15000);
    const channel = supabase.channel(`chat:${activeId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter }, (payload) => {
        const message = payload.new as Message;
        addMessages(activeId, [message]);
        if (message.sender_id !== me) {
          setIsOtherTyping(false);
          markMessagesRead(me, activeId);
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter }, (payload) => addMessages(activeId, [payload.new as Message]))
      .on("broadcast", { event: "typing" }, () => {
        setIsOtherTyping(true);
        clearTimeout(typingTimer);
        typingTimer = setTimeout(() => setIsOtherTyping(false), 3500);
      })
      .subscribe((status) => {
        // Fetch whatever arrived before the live updates started or while they were down.
        isLive = status === "SUBSCRIBED";
        if (isLive) load();
      });
    channelRef.current = channel;

    return () => {
      stale = true;
      clearInterval(poll);
      clearTimeout(typingTimer);
      setIsOtherTyping(false);
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [activeId, me, attempt, addMessages]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [lastMessageId]);

  const handleType = (text: string) => {
    setInputText(text);
    const now = Date.now();
    if (text && now - lastTypingSent.current > 2000) {
      lastTypingSent.current = now;
      channelRef.current?.send({ type: "broadcast", event: "typing", payload: {} });
    }
  };

  const loadOlder = () => attempt(async () => {
    if (!thread) return;
    const older = await getMessages(thread.id, thread.messages[0]?.created_at);
    setThread((prev) => (prev?.id === thread.id
      ? { ...prev, messages: merge(older, prev.messages), hasOlder: older.length === MESSAGE_PAGE }
      : prev));
  });

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || !activeId || !me || isSending) return;
    setIsSending(true);
    setInputText("");
    try {
      addMessages(activeId, [await sendMessage(me, activeId, text)]);
      refreshConversations();
    } catch (err) {
      setInputText(text);
      notify(err instanceof Error ? err.message : "Your message was not sent.");
    }
    setIsSending(false);
  };

  const visibleConversations = (conversations ?? []).filter((c) => c.other.name.toLowerCase().includes(searchQuery.toLowerCase()));

  if (!conversations && !error) return (
    <div className="h-[calc(100vh-100px)] flex flex-col items-center justify-center gap-6">
      <Loader2 className="animate-spin text-[#f97316]" size={40} />
      <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-300">Synchronizing Secure Protocol</p>
    </div>
  );

  return (
    <div className="h-[calc(100vh-80px)] max-w-screen-2xl mx-auto md:p-6 lg:p-8 animate-in fade-in duration-700">
      <div className="bg-white border border-slate-200/60 md:rounded-[40px] shadow-2xl h-full flex overflow-hidden">
        
        {/* LEFT: Conversation List */}
        <aside className={cn(
          "w-full md:w-80 lg:w-[400px] border-r border-slate-100 flex flex-col shrink-0 transition-all",
          !isSidebarOpen && "hidden md:flex"
        )}>
          <div className="p-8 border-b border-slate-50 space-y-6">
            <div>
              <p className="text-[10px] font-black text-[#f97316] uppercase tracking-[0.2em] mb-1">Signal Hub</p>
              <h2 className="text-2xl font-black tracking-tighter text-slate-900">Conversations</h2>
            </div>
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#f97316] transition-colors" size={16} />
              <input 
                type="text" 
                placeholder="Search conversations..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border-none rounded-2xl pl-12 pr-4 py-4 text-xs font-black uppercase tracking-widest placeholder:text-slate-300 focus:ring-4 focus:ring-orange-500/5 transition-all outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2 no-scrollbar">
            {visibleConversations.length > 0 ? visibleConversations.map((convo) => {
              const other = convo.other;
              const isActive = activeId === convo.id;
              return (
                <button 
                  key={convo.id}
                  onClick={() => { setActiveId(convo.id); setInputText(""); setIsSidebarOpen(false); }}
                  className={cn(
                    "w-full p-5 rounded-[28px] flex gap-5 transition-all text-left group",
                    isActive ? "bg-slate-900 text-white shadow-2xl shadow-slate-300" : "hover:bg-slate-50 text-slate-500"
                  )}
                >
                  <div className="h-14 w-14 rounded-2xl bg-slate-100 flex-shrink-0 flex items-center justify-center text-slate-300 font-black text-xl border border-slate-50 group-hover:bg-[#f97316] group-hover:text-white group-hover:border-transparent transition-all">
                    {other.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0 pt-1">
                    <div className="flex justify-between items-center mb-1">
                       <h4 className={cn("text-sm font-black truncate tracking-tight", isActive ? "text-white" : "text-slate-900")}>{other.name}</h4>
                       <span className="text-[9px] font-black uppercase opacity-40">{formatRelativeTime(convo.updatedAt)}</span>
                    </div>
                    <p className="text-[11px] truncate opacity-60 font-bold uppercase tracking-tighter">{convo.lastMessage || "Initialize protocol"}</p>
                  </div>
                </button>
              );
            }) : (
              <div className="p-12 text-center space-y-4">
                 <div className="h-16 w-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-200 mx-auto border border-dashed border-slate-200">
                   <MessageSquare size={24} />
                 </div>
                 <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">{error ? "Could not load conversations" : "Graph Empty"}</p>
              </div>
            )}
          </div>
        </aside>

        {/* RIGHT: Chat Window */}
        <main className={cn(
          "flex-1 flex flex-col bg-slate-50/20 relative",
          isSidebarOpen && "hidden md:flex"
        )}>
          {activeConvo ? (
            <>
              {/* Header */}
              <header className="px-6 md:px-10 py-6 border-b border-slate-100 bg-white/80 backdrop-blur-xl sticky top-0 z-20 flex justify-between items-center">
                 <div className="flex items-center gap-5">
                    <button 
                      onClick={() => setIsSidebarOpen(true)}
                      className="md:hidden h-10 w-10 flex items-center justify-center text-slate-400"
                    >
                      <ArrowLeft size={20} />
                    </button>
                    <div className="h-12 w-12 rounded-2xl bg-[#f97316] text-white flex items-center justify-center font-black text-xl shadow-lg shadow-orange-100">
                       {activeConvo.other.name.charAt(0)}
                    </div>
                    <div>
                       <h3 className="text-lg font-black text-slate-900 tracking-tight leading-none">{activeConvo.other.name}</h3>
                       {isOtherTyping ? (
                         <p className="text-[10px] font-black text-[#f97316] uppercase tracking-[0.2em] mt-1.5 flex items-center gap-2">
                           <span className="flex gap-1"><span className="h-1 w-1 bg-[#f97316] rounded-full animate-bounce" /><span className="h-1 w-1 bg-[#f97316] rounded-full animate-bounce [animation-delay:0.2s]" /><span className="h-1 w-1 bg-[#f97316] rounded-full animate-bounce [animation-delay:0.4s]" /></span>
                           Writing...
                         </p>
                       ) : (
                         <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2 mt-1.5">
                            <span className="h-1.5 w-1.5 bg-green-500 rounded-full" /> Authorized Channel
                         </p>
                       )}
                    </div>
                 </div>
                 <div className="flex items-center gap-2">
                    <Link href={`/dashboard/profile/${activeConvo.other.id}`} aria-label="View profile" title="View profile" className="h-12 w-12 rounded-2xl flex items-center justify-center text-slate-300 hover:text-slate-900 hover:bg-slate-50 transition-all"><User size={20} /></Link>
                 </div>
              </header>

              {/* Messages Area */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 md:p-12 space-y-8 no-scrollbar">
                 {thread?.id === activeId && thread.hasOlder && (
                   <button onClick={loadOlder} className="mx-auto block text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-[#f97316] transition-colors">Load earlier messages</button>
                 )}
                 {messageStream.map((msg) => {
                    const isMine = msg.sender_id === currentUser?.id;
                    return (
                      <div key={msg.id} className={cn("flex flex-col animate-in slide-in-from-bottom-2 duration-500", isMine ? "items-end" : "items-start")}>
                         <div className={cn(
                           "max-w-[85%] md:max-w-[70%] px-6 py-4 rounded-[28px] text-[15px] font-bold leading-relaxed shadow-sm relative whitespace-pre-wrap break-words",
                           isMine 
                            ? "bg-slate-900 text-white rounded-tr-none shadow-xl shadow-slate-200" 
                            : "bg-white text-slate-900 border border-slate-100 rounded-tl-none"
                         )}>
                            {msg.content}
                            {isMine && msg.is_read && (
                              <div className="absolute -bottom-5 right-0 flex items-center gap-1 text-[8px] font-black text-[#f97316] uppercase tracking-widest">
                                <ShieldCheck size={10} /> Seen
                              </div>
                            )}
                         </div>
                         <span className="text-[9px] font-black text-slate-300 mt-2 uppercase tracking-[0.1em]">{formatRelativeTime(msg.created_at)}</span>
                      </div>
                    );
                 })}
                 {messageStream.length === 0 && (
                   <div className="h-full flex flex-col items-center justify-center space-y-6">
                      <div className="h-20 w-20 bg-white rounded-[32px] flex items-center justify-center border border-slate-100 shadow-xl text-[#f97316] animate-pulse">
                        <MessageSquare size={32} />
                      </div>
                      <div className="text-center">
                        <p className="text-[11px] font-black uppercase tracking-[0.3em] text-[#f97316]">Private Conversation</p>
                        <p className="text-[10px] font-bold text-slate-400 mt-2">Initialize your professional signal.</p>
                      </div>
                   </div>
                 )}
              </div>

              {/* Input Area */}
              <footer className="p-6 md:p-10 bg-white border-t border-slate-50">
                 <form onSubmit={handleSend} className="relative group">
                    <input 
                      type="text" 
                      value={inputText}
                      onChange={e => handleType(e.target.value)}
                      maxLength={4000}
                      placeholder="Type a professional signal..." 
                      className="w-full h-16 md:h-20 bg-slate-50 border-none rounded-[28px] pl-8 pr-24 text-base font-bold placeholder:text-slate-300 focus:bg-white focus:ring-[12px] focus:ring-orange-500/5 transition-all outline-none"
                    />
                    <button 
                      type="submit"
                      disabled={!inputText.trim() || isSending}
                      className="absolute right-3 top-3 md:right-4 md:top-4 h-10 md:h-12 px-8 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] flex items-center gap-3 hover:bg-[#f97316] transition-all active:scale-90 disabled:opacity-20 shadow-xl"
                    >
                       <Send size={16} /> <span className="hidden sm:inline">Dispatch</span>
                    </button>
                 </form>
              </footer>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-12 text-center space-y-10">
               <div className="relative">
                 <div className="h-32 w-32 bg-white rounded-[40px] border border-slate-100 flex items-center justify-center text-slate-100 shadow-2xl rotate-6 animate-pulse">
                    <MessageSquare size={60} />
                 </div>
                 <div className="absolute -bottom-4 -right-4 h-16 w-16 bg-[#f97316] rounded-3xl flex items-center justify-center text-white shadow-xl -rotate-12">
                    <ShieldCheck size={32} />
                 </div>
               </div>
               <div className="space-y-4">
                  <h3 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">Signal <span className="text-[#f97316]">Intercept</span></h3>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] max-w-sm mx-auto leading-relaxed">Select a professional node from the signal hub to initialize communication protocol.</p>
               </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
