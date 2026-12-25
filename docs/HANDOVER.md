# Handover guide

## 1. Going live

1. **Supabase project.** Create one (or restore the old one) in the region closest to Dhaka. If the old project has data, download a backup first.
2. **Database.** Open *SQL Editor*, paste the whole file from `supabase/migrations/`, and run it. It works on an empty project and on one built from the old schema. **Rehearse it on a copy of the old project first.** On an old project it replaces every access rule on the app's tables and on the `profiles` and `resumes` file buckets, and moves email, phone and student ID out of the public profile. Members keep their data, but profile text over the new limits is shortened (for example a bio over 2,000 characters).
3. **Auth settings** (*Authentication*):
   - *URL Configuration:* set the Site URL, and allow `https://<your-domain>/dashboard` and `https://<your-domain>/reset-password` as redirect URLs.
   - *Email:* keep "Confirm email" on. **Connect your own SMTP provider.** Supabase's built-in email sender is only for testing and allows a handful of emails per hour, so signups would stall on launch day.
   - *Passwords:* set the minimum length to 8 and turn on leaked-password protection if your plan includes it.
   - *Rate limits:* students on campus share an IP address, so raise the sign-in and sign-up limits before a launch event.
   - *Google:* add the OAuth client, or remove the Google button.
4. **Vercel.** Set the root directory to `v2` and add the three variables from `v2/.env.example`. Rebuild after changing them: they are fixed at build time.
5. **Check on a preview deployment** before production, with two accounts: sign up, confirm the email, reset a password, apply to a job with a resume, connect, and chat live in both directions.

## 2. Daily administration

There is no admin screen yet. Staff use the Supabase *Table Editor*.

| Task | How |
| --- | --- |
| Verify a member | `profiles` > set `verified` to true |
| Change student to alumni | `profiles` > `user_type` |
| Let an alumnus post jobs | Verify them. Only verified alumni can post, because applicants hand over their CVs |
| Create an event | `events` > insert `title`, `event_date`, `time`, `location`, `description`, `category`. It becomes "past" by itself |
| Remove a post, comment or job | Delete the row |
| Remove a member | *Authentication* > *Users* > delete. Their profile and content go too |

Members choose "alumni" or "student" themselves at signup, so check who they are (for example against `profile_private.student_id`) before verifying. Student IDs are typed by members and are not checked: two accounts can carry the same one.

## 3. Capacity

- Pages are pre-built and served from Vercel's CDN, so page views barely touch a server.
- Lists load 20 items at a time and every common query has an index. In a local test with 20,000 members, 20,000 posts and 100,000 messages, key queries took between 0.3 and 20 ms.
- Live connections are opened only on the Messages and Notifications pages. Each Supabase plan limits how many can be open at once, so choose the plan by how many people you expect to be chatting at the same moment.
- Use a paid Supabase plan for the real launch: free projects pause when idle and have no daily backups.
- Limits against spam (posts, comments, messages, new chats, jobs, applications, connection requests) are in the migration: search for `rate_limit`.

## 4. Content for the university to confirm

- `/dashboard/privacy` and `/dashboard/terms` need the university's approval.
- The home page events (14 March and 5 April 2026) are fixed text and have passed: `v2/app/page.tsx`.
- Batch years for Md Faisal Kabir, Achia Nila and Zakir Hossen differ between the home page and the interviews.
- Confirm that the featured alumni agreed to their photos and quotes being used.
