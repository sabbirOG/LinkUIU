// Staff-only calls. The database refuses every one of them for anyone who is not in the admins table.
import { check, range } from "./api";
import { toEvent, toPerson } from "./mappers";
import { supabase } from "./supabase";
import type { AlumniEvent, Person, UserType } from "./types";

export interface Stats {
  members: number; joined_week: number; waiting: number; suspended: number;
  jobs: number; applications: number; events: number; reports: number;
}
export interface Member {
  id: string; name: string; user_type: UserType; dept: string | null; batch: string | null; verified: boolean;
  email: string | null; student_id: string | null; id_shared: boolean; suspended: boolean; admin: boolean; created_at: string;
}
export type MemberFilter = "waiting" | "all" | "suspended" | "staff";
export interface Report {
  id: string; item_type: "post" | "comment" | "job" | "member"; item_id: string; reason: string; reporter: string;
  author_id: string | null; author: string | null; preview: string | null; created_at: string;
}
export interface LogEntry { id: string; action: string; createdAt: string; admin: Person | null }
export interface ClientError { id: string; message: string; path: string; times: number; lastSeen: string }
export interface EventInput { title: string; description: string; event_date: string; time: string; location: string; category: string }
export interface AdminEvent extends AlumniEvent { date: string }

export const getStats = async () => check(await supabase.rpc("admin_stats")) as Stats;

export const getMembers = async (search: string, filter: MemberFilter, page: number) =>
  check(await supabase.rpc("admin_members", { search, filter, page })) as Member[];

export async function updateMember(id: string, verified: boolean, type: UserType) {
  check({ data: true, error: (await supabase.rpc("admin_update_member", { member: id, make_verified: verified, new_type: type })).error });
}

export async function suspendMember(id: string, suspend: boolean, why: string) {
  check({ data: true, error: (await supabase.rpc("admin_suspend", { member: id, suspend, why })).error });
}

export const getReports = async (page: number) => check(await supabase.rpc("admin_reports", { page })) as Report[];

export async function resolveReport(id: string, remove: boolean) {
  check({ data: true, error: (await supabase.rpc("admin_resolve_report", { report: id, remove_item: remove })).error });
}

export async function getAdminEvents(page: number): Promise<AdminEvent[]> {
  const data = check(await supabase.from("events")
    .select("id,title,description,event_date,day,month,time,location,category,attendees_count,created_at")
    .order("event_date", { ascending: false }).order("id").range(...range(page)));
  return data.map((r) => ({ ...toEvent(r), date: r.event_date }));
}

export async function saveEvent(input: EventInput, id?: string) {
  // The old schema stored day and month as text; clearing them makes the page use the real date.
  const query = id
    ? supabase.from("events").update({ ...input, day: null, month: null }).eq("id", id)
    : supabase.from("events").insert(input);
  if (!check(await query.select("id")).length) throw new Error("That event no longer exists.");
}

export async function deleteEvent(id: string) {
  check(await supabase.from("events").delete().eq("id", id).select("id"));
}

export async function getLog(page: number): Promise<LogEntry[]> {
  const data = check(await supabase.from("admin_log").select("id,action,created_at,admin:profiles!admin_log_admin_id_fkey(id,name,dept)")
    .order("created_at", { ascending: false }).order("id", { ascending: false }).range(...range(page)));
  return data.map((r) => ({ id: String(r.id), action: r.action, createdAt: r.created_at, admin: toPerson(r.admin) }));
}

export async function getClientErrors(page: number): Promise<ClientError[]> {
  const data = check(await supabase.from("client_errors").select("fingerprint,message,path,times,last_seen")
    .order("last_seen", { ascending: false }).order("fingerprint").range(...range(page)));
  return data.map((r) => ({ id: r.fingerprint, message: r.message, path: r.path, times: r.times, lastSeen: r.last_seen }));
}
