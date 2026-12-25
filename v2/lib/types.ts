export type UserType = "alumni" | "student";
export type ItemType = "post" | "job" | "event";

export interface Experience { title: string; company: string; period: string; desc: string }
export interface Education { degree: string; school: string; period: string; grade: string }
export interface SocialLinks { linkedin?: string; github?: string }

/** The part of a profile shown on cards and lists. */
export interface ProfileCard {
  id: string;
  name: string;
  userType: UserType;
  dept: string;
  batch: string;
  job: string;
  company: string;
  location: string;
  photo: string;
  verified: boolean;
  connectionsCount: number;
}

export interface Profile extends ProfileCard {
  bio: string;
  skills: string[];
  achievements: string[];
  experience: Experience[];
  education: Education[];
  links: SocialLinks;
}

export type ProfileUpdate = Partial<
  Pick<Profile, "name" | "job" | "company" | "location" | "bio" | "skills" | "achievements" | "experience" | "education" | "links" | "photo">
>;

export interface Contact { email: string; phone: string }
export interface Person { id: string; name: string; dept: string }

export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  type: string;
  category: string;
  salary: string;
  description: string;
  createdAt: string;
  author: Person | null;
}

export interface NewJob { title: string; company: string; location: string; type: string; salary: string; description: string }

export interface Application {
  id: string;
  jobId: string;
  status: string;
  appliedAt: string;
  job: Job | null;
}

export interface AlumniEvent {
  id: string;
  title: string;
  desc: string;
  day: string;
  month: string;
  time: string;
  location: string;
  category: string;
  attendees: number;
  status: "upcoming" | "past";
  createdAt: string;
}

export interface Post {
  id: string;
  content: string;
  commentsCount: number;
  createdAt: string;
  author: Person | null;
}

export interface Comment { id: string; content: string; createdAt: string; author: Person | null }

export interface AppNotification { id: string; title: string; type: string; read: boolean; createdAt: string }

export interface Conversation { id: string; other: Person; lastMessage: string; updatedAt: string }

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface ConnectionLink { id: string; status: "pending" | "accepted"; userId: string; friendId: string }
export interface NetworkMember { connectionId: string; incoming: boolean; status: "pending" | "accepted"; person: ProfileCard }
export type ConnectionState = "none" | "requested" | "incoming" | "connected";
