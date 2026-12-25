# Handover guide

## 1. Going live for free

Nothing here needs a bank card, a domain name or a paid plan. Never share a password, the database password or a **secret** key with anyone, and never put one in this repository: it is public.

1. **Create the project.** On supabase.com choose the Free plan and the Singapore or Mumbai region. Keep the *Data API* on. Leave "expose new tables automatically" off if it is offered.
2. **Set up the database.** In PowerShell, in the main project folder, copy the whole setup:

   ```powershell
   Get-Content supabase/migrations/*.sql -Raw -Encoding UTF8 | Set-Clipboard
   ```

   In Supabase open *SQL Editor*, paste, and press *Run*. Supabase may warn about "destructive" statements; on a new project there is nothing to lose. It can safely be run again. If you restore an old project instead, back it up first and rehearse on a copy: it replaces every access rule, moves contact details out of the public profile and shortens over-long text.
3. **Sign-in settings** (*Authentication*):
   - *Providers:* only Email on, with "Confirm email" **on**. This is what proves a UIU address is real. Minimum password length 8.
   - *URL Configuration:* Site URL `https://linkeduiu.vercel.app`; redirect URLs `https://linkeduiu.vercel.app/dashboard` and `https://linkeduiu.vercel.app/reset-password`.
4. **Emails, through a free Gmail account** made only for LinkedUIU:
   - Turn on 2-Step Verification in that Google account, then create an *app password* at myaccount.google.com/apppasswords.
   - In Supabase, *Authentication > Emails > SMTP settings*: host `smtp.gmail.com`, port `465`, username and sender email the full Gmail address, sender name `LinkedUIU`, password the app password. Type it there yourself.
   - *Authentication > Rate limits:* raise emails per hour (it starts at 30) and see section 3 for the campus limits.
   - Google allows about 500 emails a day, and a new account may get less. Each person needs one, so invite one department at a time.
5. **Connect the site.** From *Project Settings > API keys* copy the **publishable** key (`sb_publishable_...`), and the project address (`https://....supabase.co`). Put both in `v2/.env.local` and in Vercel as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then redeploy: they are fixed at build time. The build stops if a secret key is used by mistake.
6. **Check it.** In `v2`, run `npm run check:supabase`. It uses the public key only, changes nothing, and lists what is still wrong.
7. **First staff account.** Sign up on the site, confirm the email, then run this once in the SQL Editor. Repeat it for each member of staff:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'person@uiu.ac.bd';
   ```

   To remove someone: `delete from public.admins where user_id = (select id from auth.users where email = '...');`
8. **Try it with two accounts:** sign up, reset a password, apply to a job with a resume, connect, and chat in both directions.
9. **Before inviting many people:** make a backup (the free plan has none), and consider bot protection. For that, create a free Cloudflare Turnstile widget, set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in Vercel and redeploy, then turn on CAPTCHA protection in Supabase with the secret key. In that order: the other way round blocks every sign-in until the redeploy finishes.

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
| Everyone signs up on the same day | 2 emails per hour, team members only | Your own SMTP (step 4). Gmail stops at about 500 a day, so invite in groups |
| Many people on Messages or Notifications | 200 live connections | Beyond 200, chats refresh every 15 seconds and lists every 30 instead of instantly. Paid: 500 included, more at extra cost |
| Many people browsing | 5 GB of database traffic a month, shared processor with 0.5 GB memory | Watch *Reports* in Supabase. Paid: 250 GB and larger machines |
| Page views | 100 GB a month on Vercel | A first visit is about 0.8 MB, then mostly cached |
| Nobody visits for a week | The project is paused | `v2/vercel.json` opens the home page every 6 hours, which reads the database. This should prevent it, but Supabase does not promise what counts. It warns by email first. Paid projects are not paused |
| Something goes wrong with the data | No automatic backups | Export regularly. Paid: daily backups |

How the app keeps the load low: pages are pre-built and served from the CDN, opening the dashboard takes 4 small database requests, lists load 20 at a time, common queries are indexed, and live connections are opened only on the two pages that need them.

In a local test with 20,000 members and 100,000 messages, key queries took 0.3 to 20 ms. **This has not been measured on a real Supabase project.** Do that on a test project before launch, and ask Vercel first: their rules forbid load testing without permission.

## 4. For the university to confirm

- `/privacy` and `/terms`. They describe how the app really works, but the university must approve the wording.
- That alumni and student data may be stored on Supabase's servers outside the university.
- LinkedUIU says everywhere that students run it and that it is not official. It still uses the UIU name and logo, which needs the university's permission.
- That the featured alumni agreed to their photos and quotes being used. Batch years for Md Faisal Kabir, Achia Nila and Zakir Hossen differ between the home page and the interviews.
- The alumni stories, and the student team's address in `NEXT_PUBLIC_CONTACT_EMAIL`. Until it is set, the site shows no contact address.
