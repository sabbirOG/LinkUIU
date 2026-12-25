// The connection check must notice every dangerous setting, so it runs here against a pretend project.
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import { isSecretKey } from "../lib/secret-key.mjs";

const jwt = (role) => `x.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.y`;

test("secret keys are recognised", () => {
  for (const key of ["sb_secret_abc", jwt("service_role")]) assert.equal(isSecretKey(key), true);
  for (const key of ["sb_publishable_abc", jwt("anon"), "ci", "a.b.c", "", undefined]) assert.equal(isSecretKey(key), false);
});

async function check({ settings = {}, tables = 401, home = 200, key = "sb_publishable_test" } = {}) {
  const server = http.createServer((req, res) => {
    const body = req.url.startsWith("/auth") ? { external: { email: true, google: false }, disable_signup: false, mailer_autoconfirm: false, ...settings } : [];
    res.writeHead(req.url.startsWith("/auth") ? 200 : req.url.includes("/rpc/") ? home : tables, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const run = spawn(process.execPath, ["scripts/check-supabase.mjs"], {
    cwd: new URL("..", import.meta.url),
    env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${server.address().port}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: key },
  });
  let output = "";
  run.stdout.on("data", (d) => { output += d; });
  const code = await new Promise((done) => run.on("close", done));
  server.close();
  return { code, output };
}

test("a well configured project passes", async () => {
  const { code, output } = await check();
  assert.equal(code, 0, output);
  assert.match(output, /All good/);
});

test("dangerous settings are reported", async () => {
  const cases = [
    [{ tables: 200 }, /Do not launch/],
    [{ settings: { mailer_autoconfirm: true } }, /Confirm email/],
    [{ settings: { external: { email: true, google: true } } }, /google/],
    [{ home: 404 }, /SQL Editor/],
    [{ key: "sb_secret_abc" }, /SECRET key/],
  ];
  const results = await Promise.all(cases.map(([setup]) => check(setup)));
  results.forEach(({ code, output }, i) => {
    assert.equal(code, 1, output);
    assert.match(output, cases[i][1]);
  });
});
