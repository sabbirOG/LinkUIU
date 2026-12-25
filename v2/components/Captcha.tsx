"use client";

import { useEffect, useRef } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface Turnstile {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
}
declare global { interface Window { turnstile?: Turnstile } }

/** Off until a site key is set, so the forms work without it. */
export const captchaEnabled = Boolean(SITE_KEY);

let loading: Promise<void> | undefined;
const load = () => (loading ??= new Promise((resolve, reject) => {
  const script = document.createElement("script");
  script.src = SCRIPT;
  script.async = true;
  script.onload = () => resolve();
  script.onerror = () => { loading = undefined; reject(new Error("Turnstile did not load")); };
  document.head.append(script);
}));

/** Cloudflare Turnstile. A token works once: change `key` after each attempt to get a new one. */
export default function Captcha({ onToken }: { onToken: (token: string | undefined) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const report = useRef(onToken);
  useEffect(() => { report.current = onToken; });

  useEffect(() => {
    if (!SITE_KEY) return;
    let id: string | undefined;
    let gone = false;
    report.current(undefined);
    load().then(() => {
      if (gone || !box.current || !window.turnstile) return;
      id = window.turnstile.render(box.current, {
        sitekey: SITE_KEY,
        callback: (token: string) => report.current(token),
        "expired-callback": () => report.current(undefined),
        "error-callback": () => report.current(undefined),
      });
    }).catch(() => undefined);
    return () => {
      gone = true;
      if (id) window.turnstile?.remove(id);
    };
  }, []);

  return SITE_KEY ? <div ref={box} className="flex justify-center min-h-[65px]" /> : null;
}
