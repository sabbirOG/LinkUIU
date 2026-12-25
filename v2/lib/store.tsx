"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { isConfigured, supabase } from "./supabase";
import * as api from "./api";
import { watchErrors } from "./errors";
import type { ConnectionLink, ConnectionState, ItemType, Profile, ProfileUpdate } from "./types";

// Only what every page needs about the signed-in member lives here.
// Lists (jobs, events, people, posts) are loaded page by page where they are shown.

interface GlobalContextType {
  userSession: Session | null;
  currentUser: Profile | null;
  isLoaded: boolean;
  isAdmin: boolean;
  isSuspended: boolean;
  isCloudMode: boolean;
  retryLoad: () => void;
  updateProfile: (updates: ProfileUpdate) => Promise<boolean>;
  connectionWith: (id: string) => ConnectionState;
  connect: (id: string) => Promise<void>;
  accept: (id: string) => Promise<void>;
  disconnect: (id: string) => Promise<void>;
  isSaved: (type: ItemType, id: string) => boolean;
  toggleSaved: (type: ItemType, id: string) => Promise<void>;
  notify: (message: string) => void;
  /** Runs an action, shows any failure to the member, and reports whether it worked. */
  attempt: (action: () => Promise<unknown>) => Promise<boolean>;
  signOut: () => Promise<void>;
}

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

// Written by earlier versions with the whole directory inside; removed on sight.
const LEGACY_KEY = "linkeduiu_global_store_v2";

export function GlobalProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(!isConfigured);
  // Which user the loaded data belongs to; "loaded" means it matches the session.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [status, setStatus] = useState({ isAdmin: false, isSuspended: false });
  const [links, setLinks] = useState<ConnectionLink[]>([]);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [attemptNo, setAttemptNo] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    try { localStorage.removeItem(LEGACY_KEY); } catch { /* storage blocked: nothing to clean */ }
    if (!isConfigured) return;
    // Fires once at start with the stored session, then on every sign-in and sign-out.
    // It must stay synchronous: awaiting Supabase calls in here can deadlock its auth lock.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setSessionReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    let stale = false;
    api.bootstrap().catch(() => null).then((data) => {
      if (stale) return;
      setCurrentUser(data?.profile ?? null);
      setStatus({ isAdmin: data?.isAdmin ?? false, isSuspended: data?.suspended ?? false });
      setLinks(data?.links ?? []);
      setSaved(new Set(data?.saved));
      setLoadedFor(userId);
    });
    return () => { stale = true; };
  }, [userId, attemptNo]);

  // Only signed-in members report errors; the database refuses the rest.
  useEffect(() => (userId ? watchErrors() : undefined), [userId]);

  const isLoaded = sessionReady && (!userId || loadedFor === userId);
  const user = isLoaded && userId ? currentUser : null;

  const notify = useCallback((message: string) => {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const attempt = useCallback(async (action: () => Promise<unknown>) => {
    try {
      await action();
      return true;
    } catch (err) {
      notify(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      return false;
    }
  }, [notify]);

  const value = useMemo<GlobalContextType>(() => {
    const linkTo = (id: string) => links.find((l) => l.userId === id || l.friendId === id);
    const refreshLinks = async () => {
      if (!userId) return [];
      const fresh = await api.getConnectionLinks(userId);
      setLinks(fresh);
      return fresh;
    };
    // The other member may have asked after this page was opened, so look again before giving up.
    const findLink = async (id: string) => {
      const link = linkTo(id) ?? (await refreshLinks()).find((l) => l.userId === id || l.friendId === id);
      if (!link) throw new Error("That request is no longer available.");
      return link;
    };
    return {
      userSession: session,
      currentUser: user,
      isLoaded,
      isAdmin: Boolean(user) && status.isAdmin,
      isSuspended: isLoaded && Boolean(userId) && status.isSuspended,
      isCloudMode: isConfigured,
      retryLoad: () => { setLoadedFor(null); setAttemptNo((n) => n + 1); },
      updateProfile: (updates) => attempt(async () => {
        if (userId) setCurrentUser(await api.updateProfile(userId, updates));
      }),
      connectionWith: (id) => {
        const link = linkTo(id);
        if (!link) return "none";
        if (link.status === "accepted") return "connected";
        return link.userId === userId ? "requested" : "incoming";
      },
      connect: async (id) => {
        if (!userId) return;
        await attempt(async () => {
          try { await api.requestConnection(userId, id); } finally { await refreshLinks(); }
          notify("Connection request sent.");
        });
      },
      accept: async (id) => {
        await attempt(async () => {
          const link = await findLink(id);
          try { await api.acceptConnection(link.id); } finally { await refreshLinks(); }
        });
      },
      disconnect: async (id) => {
        await attempt(async () => { await api.removeConnection((await findLink(id)).id); await refreshLinks(); });
      },
      isSaved: (type, id) => saved.has(`${type}:${id}`),
      toggleSaved: async (type, id) => {
        if (!userId) return;
        const key = `${type}:${id}`;
        const add = !saved.has(key);
        const flip = (on: boolean) => setSaved((prev) => {
          const next = new Set(prev);
          if (on) next.add(key); else next.delete(key);
          return next;
        });
        flip(add);
        if (!(await attempt(() => api.setSaved(userId, type, id, add)))) flip(!add);
      },
      notify,
      attempt,
      signOut: async () => {
        // "local" ends this browser's session even if the server cannot be reached.
        await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
        window.location.href = "/";
      },
    };
  }, [session, user, userId, isLoaded, status, links, saved, attempt, notify]);

  return (
    <GlobalContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-[10000] pointer-events-none">
        {toast && (
          <div className="bg-[#0f172a] text-white text-xs font-bold px-6 py-3 rounded-2xl shadow-2xl text-center max-w-[90vw]">{toast}</div>
        )}
      </div>
    </GlobalContext.Provider>
  );
}

export function useGlobalStore() {
  const context = useContext(GlobalContext);
  if (!context) throw new Error("useGlobalStore must be used within GlobalProvider");
  return context;
}
