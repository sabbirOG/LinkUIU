// Every database call in the app. Lists are always paged: nothing here may read a whole table.
import { supabase } from "./supabase";
import * as map from "./mappers";
import type { ConnectionLink, ItemType, Message, NetworkMember, NewJob, Person, Profile, ProfileUpdate, UserType } from "./types";

export const PAGE = 20;
const MB = 1024 * 1024;

const CARD = "id,name,user_type,dept,batch,job_title,company,location,profile_photo,verified,connections_count";
const FULL = `${CARD},bio,skills,achievements,experience,education,links`;
const JOB = "id,title,company,location,job_type,category,salary,description,posted_at,author:profiles!jobs_posted_by_fkey(id,name,dept)";
const POST = "id,content,comments_count,created_at,author:profiles!posts_author_id_fkey(id,name,dept)";
const EVENT = "id,title,description,event_date,day,month,time,location,category,attendees_count,created_at";
const COMMENT = "id,content,created_at,author:profiles!post_comments_author_id_fkey(id,name,dept)";
const MESSAGE = "id,conversation_id,sender_id,content,is_read,created_at";

type Result<T> = { data: T; error: { message: string; code?: string } | null };

/** Turns database errors into something a member can act on. */
export function check<T>({ data, error }: Result<T>): NonNullable<T> {
  if (error) {
    if (error.code === "23505") throw new Error("You have already done that.");
    if (error.code === "42501") throw new Error("You don't have permission to do that.");
    if (error.code === "23514") throw new Error("Some of that text is too long or not valid.");
    if (error.code === "P0001") throw new Error(error.message);
    console.error("Database error:", error.code, error.message);
    throw new Error("Something went wrong. Please try again.");
  }
  return data as NonNullable<T>;
}

/** Search text with everything PostgREST or LIKE treats as syntax removed. */
export const cleanTerm = (q: string) => q.replace(/[%_*,()"'\\:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
export const isUuid = (v: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);

export const range = (page: number, size = PAGE): [number, number] => [page * size, page * size + size - 1];

// ─── Sign-in ────────────────────────────────────────────────────────────────
export interface Bootstrap { suspended: boolean; isAdmin: boolean; profile: Profile | null; links: ConnectionLink[]; saved: string[] }

/** Everything the app needs about the signed-in member, in one request. */
export async function bootstrap(): Promise<Bootstrap> {
  const data = check(await supabase.rpc("bootstrap"));
  return {
    suspended: data.suspended === true,
    isAdmin: data.is_admin === true,
    profile: data.profile ? map.toProfile(data.profile) : null,
    links: (data.links ?? []).map(toLink),
    saved: data.saved ?? [],
  };
}

export async function deleteMyAccount(me: string) {
  // Files are not covered by the database's cascade, so they go first.
  for (const bucket of ["profiles", "resumes"]) {
    const { data, error } = await supabase.storage.from(bucket).list(me, { limit: 1000 });
    if (error) throw new Error("Your files could not be deleted. Please try again.");
    if (!data.length) continue;
    const removed = await supabase.storage.from(bucket).remove(data.map((f) => `${me}/${f.name}`));
    if (removed.error) throw new Error("Your files could not be deleted. Please try again.");
  }
  check({ data: true, error: (await supabase.rpc("delete_my_account")).error });
}

export type ReportType = "post" | "comment" | "job" | "member";
export async function reportItem(me: string, type: ReportType, id: string, reason: string) {
  const { error } = await supabase.from("reports").insert({ reporter_id: me, item_type: type, item_id: id, reason });
  if (error?.code === "23505") throw new Error("You have already reported this.");
  check({ data: true, error });
}

// ─── Profiles ───────────────────────────────────────────────────────────────
export async function getProfile(id: string) {
  const { data, error } = await supabase.from("profiles").select(FULL).eq("id", id).maybeSingle();
  check({ data: true, error });
  return data ? map.toProfile(data) : null;
}

export async function getContact(id: string) {
  const data = check(await supabase.from("profile_private").select("email,phone").eq("id", id).limit(1));
  return { email: data[0]?.email ?? "", phone: data[0]?.phone ?? "" };
}

export async function updateProfile(id: string, updates: ProfileUpdate) {
  return map.toProfile(check(await supabase.from("profiles").update(map.toProfileRow(updates)).eq("id", id).select(FULL).single()));
}

export async function completeProfile(type: UserType, dept: string, batch: string, studentId: string) {
  check({ data: true, error: (await supabase.rpc("complete_profile", { kind: type, department: dept, batch_code: batch, sid: studentId })).error });
}

export type DirectorySort = "recent" | "batch" | "name";
export interface DirectoryQuery { q: string; depts: string[]; years: string[]; sort: DirectorySort; me: string }

type DirectoryFilter = Omit<DirectoryQuery, "sort">;
function directoryQuery({ q, depts, years, me }: DirectoryFilter, columns: string, count = false) {
  let query = supabase.from("profiles").select(columns, count ? { count: "estimated", head: true } : undefined).neq("id", me);
  const term = cleanTerm(q).toLowerCase();
  if (term) query = query.ilike("search_text", `%${term}%`);
  if (depts.length) query = query.in("dept", depts);
  // Batch codes are year + trimester: "221" is Spring 2022.
  if (years.length) query = query.or(years.map((y) => `batch.like.${y.slice(-2)}*`).join(","));
  return query;
}

export async function getDirectory({ sort, ...filter }: DirectoryQuery, page: number) {
  let query = directoryQuery(filter, CARD);
  if (sort === "name") query = query.order("name");
  else if (sort === "batch") query = query.order("batch", { nullsFirst: false });
  else query = query.order("updated_at", { ascending: false });
  const data = check(await query.order("id").range(...range(page))) as unknown as Record<string, unknown>[];
  return data.map(map.toProfileCard);
}

export async function countDirectory(filter: DirectoryFilter) {
  const res = await directoryQuery(filter, "id", true);
  check({ data: true, error: res.error });
  return res.count ?? 0;
}

export async function uploadPhoto(userId: string, file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Please choose a JPG, PNG or WebP image.");
  if (file.size > 2 * MB) throw new Error("Please choose an image smaller than 2 MB.");
  const path = `${userId}/profile.jpg`;
  const { error } = await supabase.storage.from("profiles").upload(path, file, { upsert: true, contentType: file.type, cacheControl: "31536000" });
  if (error) throw new Error("The photo could not be uploaded. Please try again.");
  // The path never changes, so the version makes browsers fetch the new picture.
  return `${supabase.storage.from("profiles").getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
}

// ─── Jobs ───────────────────────────────────────────────────────────────────
export const JOB_TYPES = ["Full-time", "Part-time", "Hybrid", "Remote", "Contract", "Internship"];

export function jobCategory(dept: string) {
  if (["CSE", "EEE", "CE", "BSDS", "MSCSE"].includes(dept)) return "Engineering";
  if (["BBA", "BBA in AIS", "BS in Economics", "MBA", "EMBA", "MS in Economics"].includes(dept)) return "Business";
  return "General";
}

export async function getJobs({ q, types, category }: { q: string; types: string[]; category?: string }, page: number) {
  let query = supabase.from("jobs").select(JOB);
  const term = cleanTerm(q);
  if (term) query = query.or(`title.ilike.%${term}%,company.ilike.%${term}%`);
  if (types.length) query = query.in("job_type", types);
  if (category) query = query.eq("category", category);
  return check(await query.order("posted_at", { ascending: false }).order("id").range(...range(page))).map(map.toJob);
}

export async function createJob(me: string, dept: string, { type, ...job }: NewJob) {
  check(await supabase.from("jobs").insert({ ...job, job_type: type, category: jobCategory(dept), posted_by: me }).select("id"));
}

export async function getMyApplications(me: string) {
  return check(await supabase.from("job_applications").select(`id,job_id,status,applied_at,job:jobs(${JOB})`)
    .eq("applicant_id", me).order("applied_at", { ascending: false }).limit(200)).map(map.toApplication);
}

export interface ReceivedApplication {
  id: string; status: string; appliedAt: string; coverLetter: string; resumePath: string; jobTitle: string; applicant: Person | null;
}

export async function getReceivedApplications(me: string, page: number): Promise<ReceivedApplication[]> {
  const data = check(await supabase.from("job_applications")
    .select("id,status,applied_at,cover_letter,resume_url,job:jobs!inner(title,posted_by),applicant:profiles!job_applications_applicant_id_fkey(id,name,dept)")
    .eq("job.posted_by", me).order("applied_at", { ascending: false }).order("id").range(...range(page)));
  return data.map((r) => ({
    id: r.id,
    status: r.status ?? "Applied",
    appliedAt: r.applied_at ?? "",
    coverLetter: r.cover_letter ?? "",
    resumePath: r.resume_url ?? "",
    jobTitle: (r.job as unknown as { title: string }).title,
    applicant: map.toPerson(r.applicant),
  }));
}

export async function setApplicationStatus(id: string, status: "Hired" | "Rejected") {
  const data = check(await supabase.from("job_applications").update({ status }).eq("id", id).select("id"));
  if (!data.length) throw new Error("That application is no longer available.");
}

/** A private link to a resume that stops working after five minutes. */
export async function getResumeUrl(path: string) {
  const { data, error } = await supabase.storage.from("resumes").createSignedUrl(path, 300);
  if (error) throw new Error("This resume could not be opened.");
  return data.signedUrl;
}

const RESUME_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export async function applyToJob(me: string, jobId: string, coverLetter: string, resume: File | null) {
  let path = "";
  if (resume) {
    const ext = resume.name.split(".").pop()?.toLowerCase() ?? "";
    if (!RESUME_TYPES[ext]) throw new Error("Please attach a PDF, DOC or DOCX file.");
    if (resume.size > 5 * MB) throw new Error("Your resume must be smaller than 5 MB.");
    path = `${me}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("resumes").upload(path, resume, { contentType: RESUME_TYPES[ext] });
    if (error) throw new Error("Your resume could not be uploaded. Please try again.");
  }
  const { error } = await supabase.from("job_applications")
    .insert({ job_id: jobId, applicant_id: me, cover_letter: coverLetter.trim(), resume_url: path });
  if (error && path) await supabase.storage.from("resumes").remove([path]);
  if (error?.code === "42501") throw new Error("You cannot apply to a job you posted.");
  check({ data: true, error });
}

// ─── Events ─────────────────────────────────────────────────────────────────
export async function getEvents({ q, tab }: { q: string; tab: string }, page: number) {
  let query = supabase.from("events").select(EVENT);
  const term = cleanTerm(q);
  if (term) query = query.or(`title.ilike.%${term}%,category.ilike.%${term}%`);
  if (tab === "upcoming") query = query.gte("event_date", map.today());
  if (tab === "past") query = query.lt("event_date", map.today());
  return check(await query.order("event_date", { ascending: tab === "upcoming" }).order("id").range(...range(page))).map(map.toEvent);
}

export async function getJoinedEvents(me: string) {
  return check(await supabase.from("event_attendance").select("event_id").eq("profile_id", me).limit(500)).map((r) => r.event_id as string);
}

export async function joinEvent(me: string, eventId: string) {
  check({ data: true, error: (await supabase.from("event_attendance").insert({ event_id: eventId, profile_id: me })).error });
}

// ─── Feed ───────────────────────────────────────────────────────────────────
export async function getPosts(page: number) {
  return check(await supabase.from("posts").select(POST).order("created_at", { ascending: false }).order("id").range(...range(page))).map(map.toPost);
}

export async function createPost(me: string, content: string) {
  return map.toPost(check(await supabase.from("posts").insert({ author_id: me, content: content.trim() }).select(POST).single()));
}

export async function deletePost(id: string) {
  check(await supabase.from("posts").delete().eq("id", id).select("id"));
}

export async function getComments(postId: string) {
  return check(await supabase.from("post_comments").select(COMMENT).eq("post_id", postId)
    .order("created_at", { ascending: false }).limit(50)).map(map.toComment).reverse();
}

export async function addComment(me: string, postId: string, content: string) {
  return map.toComment(check(await supabase.from("post_comments")
    .insert({ post_id: postId, author_id: me, content: content.trim() }).select(COMMENT).single()));
}

export async function setSaved(me: string, type: ItemType, id: string, saved: boolean) {
  const { error } = saved
    ? await supabase.from("saved_items").insert({ user_id: me, item_type: type, item_id: id })
    : await supabase.from("saved_items").delete().eq("user_id", me).eq("item_type", type).eq("item_id", id);
  if (error?.code !== "23505") check({ data: true, error });
}

// ─── Connections ────────────────────────────────────────────────────────────
const toLink = (r: { id: string; status: ConnectionLink["status"]; user_id: string; friend_id: string }): ConnectionLink =>
  ({ id: r.id, status: r.status, userId: r.user_id, friendId: r.friend_id });

export async function getConnectionLinks(me: string): Promise<ConnectionLink[]> {
  return check(await supabase.from("connections").select("id,status,user_id,friend_id")
    .or(`user_id.eq.${me},friend_id.eq.${me}`).order("created_at", { ascending: false }).limit(1000))
    .map(toLink);
}

export async function getNetwork(me: string, tab: "my-network" | "requests", page: number): Promise<NetworkMember[]> {
  let query = supabase.from("connections")
    .select(`id,status,user_id,requester:profiles!connections_user_id_fkey(${CARD}),addressee:profiles!connections_friend_id_fkey(${CARD})`);
  query = tab === "requests"
    ? query.eq("friend_id", me).eq("status", "pending")
    : query.or(`user_id.eq.${me},friend_id.eq.${me}`).eq("status", "accepted");
  const data = check(await query.order("created_at", { ascending: false }).order("id").range(...range(page, 100)));
  return data.map((r) => {
    const incoming = r.user_id !== me;
    const person = (incoming ? r.requester : r.addressee) as unknown as Record<string, unknown>;
    return { connectionId: r.id, status: r.status, incoming, person: map.toProfileCard(person ?? {}) };
  });
}

export async function requestConnection(me: string, friendId: string) {
  check({ data: true, error: (await supabase.from("connections").insert({ user_id: me, friend_id: friendId })).error });
}

export async function acceptConnection(id: string) {
  const data = check(await supabase.from("connections").update({ status: "accepted" }).eq("id", id).select("id"));
  if (!data.length) throw new Error("That request is no longer available.");
}

export async function removeConnection(id: string) {
  check({ data: true, error: (await supabase.from("connections").delete().eq("id", id)).error });
}

// ─── Messages ───────────────────────────────────────────────────────────────
const CONVERSATION = "id,user_1_id,user_2_id,last_message,updated_at,user_1:profiles!conversations_user_1_id_fkey(id,name,dept),user_2:profiles!conversations_user_2_id_fkey(id,name,dept)";

export async function getConversations(me: string) {
  return check(await supabase.from("conversations").select(CONVERSATION)
    .or(`user_1_id.eq.${me},user_2_id.eq.${me}`).order("updated_at", { ascending: false }).limit(100))
    .map((r) => map.toConversation(r, me));
}

export async function getConversation(me: string, id: string) {
  return map.toConversation(check(await supabase.from("conversations").select(CONVERSATION).eq("id", id).single()), me);
}

export async function openConversation(otherId: string): Promise<string> {
  return check(await supabase.rpc("get_or_create_conversation", { other_user: otherId }));
}

export const MESSAGE_PAGE = 50;
/** One page of messages, oldest first. Pass the oldest loaded timestamp to go further back. */
export async function getMessages(conversationId: string, before?: string): Promise<Message[]> {
  let query = supabase.from("messages").select(MESSAGE).eq("conversation_id", conversationId);
  if (before) query = query.lt("created_at", before);
  return (check(await query.order("created_at", { ascending: false }).limit(MESSAGE_PAGE)) as Message[]).reverse();
}

export async function sendMessage(me: string, conversationId: string, content: string): Promise<Message> {
  return check(await supabase.from("messages")
    .insert({ conversation_id: conversationId, sender_id: me, content: content.trim() }).select(MESSAGE).single()) as Message;
}

export async function markMessagesRead(me: string, conversationId: string) {
  await supabase.from("messages").update({ is_read: true }).eq("conversation_id", conversationId).neq("sender_id", me).eq("is_read", false);
}

// ─── Notifications ──────────────────────────────────────────────────────────
export async function getNotifications(me: string, type: string, page: number) {
  let query = supabase.from("notifications").select("id,title,type,is_read,created_at").eq("profile_id", me);
  if (type !== "all") query = query.eq("type", type);
  return check(await query.order("created_at", { ascending: false }).order("id").range(...range(page))).map(map.toNotification);
}

export async function getUnreadCount(me: string) {
  const res = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("profile_id", me).eq("is_read", false);
  check({ data: true, error: res.error });
  return res.count ?? 0;
}

export async function markNotificationsRead(me: string, id?: string) {
  let query = supabase.from("notifications").update({ is_read: true }).eq("profile_id", me).eq("is_read", false);
  if (id) query = query.eq("id", id);
  check({ data: true, error: (await query).error });
}

// ─── Global search ──────────────────────────────────────────────────────────
export async function searchAll(q: string) {
  const term = cleanTerm(q);
  if (term.length < 2) return { alumni: [], jobs: [], events: [] };
  const [alumni, jobs, events] = await Promise.all([
    supabase.from("profiles").select(CARD).ilike("search_text", `%${term.toLowerCase()}%`).order("name").limit(3),
    supabase.from("jobs").select(JOB).or(`title.ilike.%${term}%,company.ilike.%${term}%`).order("posted_at", { ascending: false }).limit(3),
    supabase.from("events").select(EVENT).ilike("title", `%${term}%`).order("event_date", { ascending: false }).limit(3),
  ]);
  return { alumni: check(alumni).map(map.toProfileCard), jobs: check(jobs).map(map.toJob), events: check(events).map(map.toEvent) };
}
