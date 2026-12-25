# Handover guide

## 1. Going live

1. **Supabase project.** Create one, or restore the old one, in the region closest to Dhaka. If the old project has data, download a backup first and rehearse on a copy.
2. **Database.** In the *SQL Editor*, run every file in `supabase/migrations/` in order of its name, each as a whole. They work on an empty project and on one built from the old schema, where they:
   - replace every access rule on the app's tables and on the `profiles` and `resumes` file buckets
   - move email, phone and student ID out of the public profile
   - shorten profile text over the new limits (for example a bio over 2,000 characters)
3. **First staff account.** Sign up on the site, then run this once with that person's email. Repeat it for each member of staff:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'person@uiu.ac.bd';
   ```

   To remove someone: `delete from public.admins where user_id = (select id from auth.users where email = '...');`
4. **Auth settings** (*Authentication*):
   - *URL Configuration:* set the Site URL, and allow `https://<your-domain>/dashboard` and `https://<your-domain>/reset-password` as redirect URLs.
   - *Email:* keep "Confirm email" on and **connect your own SMTP provider** (possible on the free plan). The built-in sender only writes to members of your Supabase team, twice an hour. After connecting SMTP, raise the hourly email limit too.
   - *Rate limits:* see section 3. The defaults block a campus.
   - *Passwords:* set the minimum length to 8.
   - *Providers:* leave only Email switched on. The site has no Google or other social sign-in.
   - *Bot protection (optional, free):* create a Cloudflare Turnstile widget, set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in Vercel and redeploy, then turn on CAPTCHA protection in Supabase with the secret key. In that order: the other way round blocks every sign-in until the redeploy finishes.
5. **Vercel.** Set the root directory to `v2` and add the variables from `v2/.env.example`. Redeploy after changing them: they are fixed at build time.
6. **Check on a preview deployment** with two accounts: sign up, confirm the email, reset a password, apply to a job with a resume, connect, and chat live in both directions.

## 2. Daily administration

Staff see a shield icon in the menu that opens the **Control Center** (`/dashboard/admin`).

| Tab | What staff do there |
| --- | --- |
| Members | Verify alumni, correct student/alumni, suspend and restore. Search by name, email or student ID |
| Events | Create, edit and delete events. They become "past" by themselves |
| Reports | Review posts, comments, jobs and members reported by others: remove, suspend or close |
| Activity | Who on staff did what, and errors that members ran into (kept 30 days) |

- **Only verified alumni can post jobs**, because applicants hand over their CVs.
- **Only UIU email addresses can have an account**, for alumni and students. The database refuses everything else, however the account is created. This only proves anything while "Confirm email" is on, so never turn it off. To allow other addresses, change `is_uiu_email()` in the first migration and the matching rule in `v2/lib/auth.ts`.
- Members type their own student ID and it is not checked. The Members tab warns when two accounts share one. Confirm who someone is before verifying them.
- A suspended member loses all access at once, and keeps their data in case they are restored.
- Members can delete their own account from the menu on their profile.

## 3. Many students at once

Figures are from Supabase and Vercel's published limits in December 2026. Check them again before launch.

| What happens | Free plan | What to do |
| --- | --- | --- |
| Everyone signs in on campus Wi-Fi, which looks like one address | 150 sign-ins and session renewals per 5 minutes per address | *Authentication > Rate Limits*: raise "token refreshes" (which also covers sign-in) and "sign-ups" to fit the crowd |
| Everyone signs up on the same day | 2 emails per hour, team members only | Your own SMTP provider, with a daily quota above the number of students |
| Many people on Messages or Notifications | 200 live connections | Beyond 200, chats refresh every 15 seconds and lists every 30 instead of instantly. Paid: 500 included, more at extra cost |
| Many people browsing | 5 GB of database traffic a month, shared processor with 0.5 GB memory | Watch *Reports* in Supabase. Paid: 250 GB and larger machines |
| Page views | 100 GB a month on Vercel | A first visit is about 0.8 MB, then mostly cached |
| Nobody visits for a week | The project is paused | Paid projects are not paused |
| Something goes wrong with the data | No automatic backups | Export regularly. Paid: daily backups |

How the app keeps the load low: pages are pre-built and served from the CDN, opening the dashboard takes 4 small database requests, lists load 20 at a time, common queries are indexed, and live connections are opened only on the two pages that need them.

In a local test with 20,000 members and 100,000 messages, key queries took 0.3 to 20 ms. **This has not been measured on a real Supabase project.** Do that on a test project before launch, and ask Vercel first: their rules forbid load testing without permission.

## 4. For the university to confirm

- `/privacy` and `/terms`. They describe how the app really works, but the university must approve the wording.
- That alumni and student data may be stored on Supabase's servers outside the university.
- LinkedUIU says everywhere that students run it and that it is not official. It still uses the UIU name and logo, which needs the university's permission.
- That the featured alumni agreed to their photos and quotes being used. Batch years for Md Faisal Kabir, Achia Nila and Zakir Hossen differ between the home page and the interviews.
- The alumni stories, and the student team's address in `NEXT_PUBLIC_CONTACT_EMAIL`. Until it is set, the site shows no contact address.
