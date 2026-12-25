// Database rows in, UI models out. Every nullable column gets a safe default here,
// so no page has to guard against missing data.
import type {
  AlumniEvent, Application, AppNotification, Comment, Conversation, Education, Experience, Job,
  Person, Post, Profile, ProfileCard, ProfileUpdate, SocialLinks,
} from "./types";

type Row = Record<string, unknown>;

const str = (v: unknown): string => (typeof v === "string" ? v : v == null ? "" : String(v));
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
const rows = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
const asRow = (v: unknown): Row | null => {
  const one = Array.isArray(v) ? v[0] : v;
  return one && typeof one === "object" ? (one as Row) : null;
};

export function toPerson(v: unknown): Person | null {
  const r = asRow(v);
  return r ? { id: str(r.id), name: str(r.name) || "UIU Member", dept: str(r.dept) } : null;
}

export function toProfileCard(r: Row): ProfileCard {
  return {
    id: str(r.id),
    name: str(r.name) || "UIU Member",
    userType: r.user_type === "alumni" ? "alumni" : "student",
    dept: str(r.dept),
    batch: str(r.batch),
    job: str(r.job_title),
    company: str(r.company),
    location: str(r.location),
    photo: str(r.profile_photo),
    verified: r.verified === true,
    connectionsCount: num(r.connections_count),
  };
}

export function toProfile(r: Row): Profile {
  const links = asRow(r.links) ?? {};
  return {
    ...toProfileCard(r),
    bio: str(r.bio),
    skills: strings(r.skills),
    achievements: strings(r.achievements),
    experience: rows(r.experience).map((e): Experience => ({
      title: str(e.title), company: str(e.company), period: str(e.period), desc: str(e.desc),
    })),
    education: rows(r.education).map((e): Education => ({
      degree: str(e.degree), school: str(e.school), period: str(e.period), grade: str(e.grade),
    })),
    links: { linkedin: str(links.linkedin), github: str(links.github) } satisfies SocialLinks,
  };
}

export function toProfileRow({ job, photo, ...rest }: ProfileUpdate): Row {
  return {
    ...rest,
    ...(job !== undefined && { job_title: job }),
    ...(photo !== undefined && { profile_photo: photo }),
  };
}

export function toJob(r: Row): Job {
  return {
    id: str(r.id),
    title: str(r.title),
    company: str(r.company),
    location: str(r.location),
    type: str(r.job_type) || "Full-time",
    category: str(r.category) || "General",
    salary: str(r.salary),
    description: str(r.description),
    createdAt: str(r.posted_at),
    author: toPerson(r.author),
  };
}

export function toApplication(r: Row): Application {
  const job = asRow(r.job);
  return {
    id: str(r.id),
    jobId: str(r.job_id),
    status: str(r.status) || "Applied",
    appliedAt: str(r.applied_at),
    job: job && toJob(job),
  };
}

/** Today's date in Dhaka as YYYY-MM-DD, so events do not expire early or late. */
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

export function toEvent(r: Row): AlumniEvent {
  const date = str(r.event_date).slice(0, 10);
  const parsed = new Date(`${date}T00:00:00Z`);
  const valid = !Number.isNaN(parsed.getTime());
  return {
    id: str(r.id),
    title: str(r.title),
    desc: str(r.description),
    day: str(r.day) || (valid ? String(parsed.getUTCDate()).padStart(2, "0") : "--"),
    month: str(r.month) || (valid ? parsed.toLocaleString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase() : ""),
    time: str(r.time) || "TBA",
    location: str(r.location) || "TBA",
    category: str(r.category) || "General",
    attendees: num(r.attendees_count),
    status: date >= today() ? "upcoming" : "past",
    createdAt: str(r.created_at),
  };
}

export function toPost(r: Row): Post {
  return {
    id: str(r.id),
    content: str(r.content),
    commentsCount: num(r.comments_count),
    createdAt: str(r.created_at),
    author: toPerson(r.author),
  };
}

export function toComment(r: Row): Comment {
  return { id: str(r.id), content: str(r.content), createdAt: str(r.created_at), author: toPerson(r.author) };
}

export function toNotification(r: Row): AppNotification {
  return { id: str(r.id), title: str(r.title), type: str(r.type) || "system", read: r.is_read === true, createdAt: str(r.created_at) };
}

export function toConversation(r: Row, me: string): Conversation {
  const other = toPerson(r.user_1_id === me ? r.user_2 : r.user_1);
  return {
    id: str(r.id),
    other: other ?? { id: "", name: "UIU Member", dept: "" },
    lastMessage: str(r.last_message),
    updatedAt: str(r.updated_at),
  };
}
