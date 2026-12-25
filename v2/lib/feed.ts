import type { AlumniEvent, Job, Person, Post } from "./types";

type FeedBase = { feedId: string; createdAt: string; author: Person | null };
export type FeedItem =
  | (FeedBase & { type: "post"; item: Post })
  | (FeedBase & { type: "job"; item: Job })
  | (FeedBase & { type: "event"; item: AlumniEvent });

const WEIGHTS = { job: 1.2, event: 1.0, post: 0.8 };

/** Newer items rank higher; jobs weigh a little more, and so does your own department. */
export function rankFeed(posts: Post[], jobs: Job[], events: AlumniEvent[], dept: string, now: number): FeedItem[] {
  const stream: FeedItem[] = [
    ...posts.map((item) => ({ type: "post" as const, feedId: `post-${item.id}`, createdAt: item.createdAt, author: item.author, item })),
    ...jobs.map((item) => ({ type: "job" as const, feedId: `job-${item.id}`, createdAt: item.createdAt, author: item.author, item })),
    ...events.map((item) => ({ type: "event" as const, feedId: `event-${item.id}`, createdAt: item.createdAt, author: null, item })),
  ];
  const score = (entry: FeedItem) => {
    const time = new Date(entry.createdAt).getTime();
    const ageHours = Number.isNaN(time) ? 1e6 : Math.max(0, (now - time) / 3600000);
    const boost = dept && entry.author?.dept === dept ? 1.5 : 1;
    return (WEIGHTS[entry.type] * boost) / Math.pow(ageHours + 2, 1.8);
  };
  return stream.map((entry) => ({ entry, s: score(entry) })).sort((a, b) => b.s - a.s).map(({ entry }) => entry);
}
