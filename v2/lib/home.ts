import { toEvent } from "./mappers";
import type { AlumniEvent } from "./types";

export interface HomeFacts { members: number; alumni: number; jobs: number; events: AlumniEvent[] }

const EMPTY: HomeFacts = { members: 0, alumni: 0, jobs: 0, events: [] };

/** Facts for the public home page. The page still works, with less on it, if the database cannot be reached. */
export async function getHomeFacts(): Promise<HomeFacts> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return EMPTY;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/public_home`, { headers: { apikey: key }, next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return EMPTY;
    const data = await res.json();
    return { members: data.members, alumni: data.alumni, jobs: data.jobs, events: data.events.map(toEvent) };
  } catch {
    return EMPTY;
  }
}
