import { supabase } from "./supabase";

const seen = new Set<string>();

/** Records an unexpected error for staff to see. Never throws, and sends each error once per visit. */
export function reportError(error: unknown) {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  // Replace ids so the same fault groups together and no member is identified.
  const path = window.location.pathname.replace(/[0-9a-f-]{36}/gi, ":id");
  if (seen.has(path + message)) return;
  seen.add(path + message);
  supabase.rpc("log_client_error", { message, path }).then(undefined, () => undefined);
}

export function watchErrors() {
  const onError = (e: ErrorEvent) => reportError(e.error ?? e.message);
  const onRejection = (e: PromiseRejectionEvent) => reportError(e.reason);
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
  };
}
