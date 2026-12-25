// Checks a Supabase project from the outside, with the public key only. Changes nothing.
// Run inside v2 with: npm run check:supabase
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { isSecretKey } from "../lib/secret-key.mjs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local"); // Does not replace variables that are already set.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, "");
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

let problems = 0;
const report = (good, done, todo) => {
  console.log(good ? `  OK    ${done}` : `  FIX   ${todo}`);
  if (!good) problems++;
};
async function call(path) {
  const res = await fetch(url + path, { headers: { apikey: key }, signal: AbortSignal.timeout(15000) });
  return { ok: res.ok, status: res.status, body: await res.json().catch(() => null) };
}

async function main() {
  if (!url || !key) return report(false, "", "Put NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in v2/.env.local.");
  if (isSecretKey(key)) return report(false, "", "This is the SECRET key. Use the publishable key, and replace the secret one in Supabase if it was ever shared.");

  console.log(`Checking ${url}\n`);
  const settings = await call("/auth/v1/settings").catch(() => null);
  if (!settings) return report(false, "", "The project cannot be reached. Check the address, and that the project is not paused.");
  if (!settings.ok) return report(false, "", `The key was refused (${settings.status}). Copy the publishable key again.`);
  report(true, "The project answers and the key is accepted");

  const auth = settings.body ?? {};
  const others = Object.entries(auth.external ?? {}).filter(([name, on]) => on && name !== "email").map(([name]) => name);
  report(auth.external?.email && !auth.disable_signup, "Sign-up with email is on", "Turn on the Email provider and allow new sign-ups.");
  report(auth.mailer_autoconfirm === false, "New members must confirm their email", 'Turn on "Confirm email". Without it anyone can claim a UIU address.');
  report(!others.length, "No other way to sign in is on", `Turn off these sign-in providers: ${others.join(", ")}.`);

  const home = await call("/rest/v1/rpc/public_home");
  report(home.ok, "The database is set up", "Run the files in supabase/migrations in the SQL Editor.");

  if (home.ok) {
    const dir = new URL("../../supabase/migrations/", import.meta.url);
    const sql = readdirSync(dir).map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
    const tables = [...new Set([...sql.matchAll(/create table (?:if not exists )?public\.(\w+)/gi)].map((m) => m[1]))];
    const answers = await Promise.all(tables.map(async (t) => [t, (await call(`/rest/v1/${t}?select=*&limit=1`)).status]));
    const open = answers.filter(([, status]) => status < 400).map(([t]) => t);
    const unclear = answers.filter(([, status]) => status >= 400 && status !== 401 && status !== 403).map(([t, status]) => `${t} (${status})`);
    report(!open.length, `All ${tables.length} tables are closed to visitors who are not signed in`, `Visitors can read these tables: ${open.join(", ")}. Do not launch.`);
    if (unclear.length) report(false, "", `These tables did not answer as expected: ${unclear.join(", ")}.`);
  }
}

await main();
console.log(problems ? `\n${problems} to fix.` : "\nAll good. Not visible from here: the email sender (SMTP), redirect addresses and rate limits.");
process.exitCode = problems ? 1 : 0; // process.exit() can crash Node on Windows while connections close.
