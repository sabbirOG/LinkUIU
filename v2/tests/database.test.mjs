// Runs the real migration on an in-memory Postgres and checks who can do what.
import { test, before, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const dir = new URL("../../supabase/migrations/", import.meta.url);
const migrations = readdirSync(dir).sort().map((f) => readFileSync(new URL(f, dir), "utf8"));

// The parts of a Supabase project the migration relies on.
const SUPABASE = `
create role anon nologin; create role authenticated nologin;
create schema auth; create schema storage; create schema extensions;
grant usage on schema public, auth, storage, extensions to anon, authenticated;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
grant all on storage.objects to anon, authenticated;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
create publication supabase_realtime;
alter default privileges in schema public grant all on tables to anon, authenticated;`;

const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const [ALUM, STUDENT, OTHER] = [id(1), id(2), id(3)];

async function open() {
  const db = new PGlite({ extensions: { pg_trgm } });
  await db.exec(SUPABASE);
  return db;
}
const signUp = (db, uid, email, meta) =>
  db.query("insert into auth.users values ($1, $2, $3)", [uid, email, JSON.stringify(meta)]);

/** Run SQL the way the API does: as a role, with that user's id. */
async function as(db, uid, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.uid', $1, true)", [uid ?? ""]);
    await tx.exec(`set local role ${uid ? "authenticated" : "anon"}`);
    return tx.query(sql, params);
  });
}
const denied = (p) => assert.rejects(p, /permission denied|row-level security/);

describe("fresh project", () => {
  let db, job, convo;
  before(async () => {
    db = await open();
    for (const m of migrations) await db.exec(m);
    await signUp(db, ALUM, "alum@example.test", { full_name: "Alum One", user_type: "alumni", dept: "CSE", batch: "221", student_id: "011 221 001" });
    await signUp(db, STUDENT, "stud@example.test", { full_name: "Stud Two", user_type: "student", dept: "EEE", batch: "231", student_id: "011231002" });
    await signUp(db, OTHER, "other@example.test", {});
    await denied(as(db, ALUM, "insert into jobs (posted_by,title,company,location) values ($1,'Dev','ACME','Dhaka')", [ALUM]));
    await db.query("update profiles set verified=true where id=$1", [ALUM]);
    job = (await as(db, ALUM, "insert into jobs (posted_by,title,company,location) values ($1,'Dev','ACME','Dhaka') returning id", [ALUM])).rows[0].id;
    convo = (await as(db, ALUM, "select get_or_create_conversation($1) id", [STUDENT])).rows[0].id;
  });

  test("migration can run twice", async () => {
    for (const m of migrations) await db.exec(m);
  });
  test("signup saves batch and keeps contact details private", async () => {
    const { rows } = await as(db, STUDENT, "select * from profiles where id=$1", [ALUM]);
    assert.equal(rows[0].batch, "221");
    assert.ok(!("email" in rows[0]) && !("phone" in rows[0]) && !("student_id" in rows[0]));
    assert.equal((await as(db, STUDENT, "select * from profile_private")).rows.length, 1);
  });
  test("signup without metadata (Google) still gets a profile", async () => {
    const { rows } = await db.query("select name,user_type from profiles where id=$1", [OTHER]);
    assert.deepEqual(rows[0], { name: "other", user_type: "student" });
  });
  test("signed-out visitors can read and write nothing", async () => {
    const { rows } = await db.query("select tablename t from pg_tables where schemaname='public'");
    assert.ok(rows.length >= 13);
    for (const { t } of rows) {
      await denied(as(db, null, `select * from ${t}`));
      await denied(as(db, null, `delete from ${t}`));
    }
    await denied(as(db, null, "select get_or_create_conversation($1)", [ALUM]));
  });
  test("no table is left without row level security", async () => {
    assert.deepEqual((await db.query("select tablename from pg_tables where schemaname='public' and not rowsecurity")).rows, []);
  });
  test("users cannot verify or promote themselves, or edit others", async () => {
    await denied(as(db, STUDENT, "update profiles set verified=true where id=$1", [STUDENT]));
    await denied(as(db, STUDENT, "update profiles set user_type='alumni' where id=$1", [STUDENT]));
    await denied(as(db, STUDENT, "update profiles set connections_count=999 where id=$1", [STUDENT]));
    assert.equal((await as(db, STUDENT, "update profiles set bio='x' where id=$1", [ALUM])).affectedRows, 0);
    assert.equal((await as(db, STUDENT, "update profiles set job_title='CTO' where id=$1", [STUDENT])).affectedRows, 1);
  });
  test("a profile cannot be made large enough to break other browsers", async () => {
    await assert.rejects(as(db, STUDENT, "update profiles set bio=repeat('x',6000000) where id=$1", [STUDENT]), /profiles_limits/);
    await assert.rejects(as(db, STUDENT, "update profiles set skills=array[repeat('x',9000)] where id=$1", [STUDENT]), /profiles_limits/);
    await assert.rejects(as(db, STUDENT, "update profiles set skills=array_fill(null::text, array[100000]) where id=$1", [STUDENT]), /profiles_limits/);
    await assert.rejects(as(db, STUDENT, "update profiles set experience='{}' where id=$1", [STUDENT]), /profiles_limits/);
  });
  test("only verified alumni post jobs, and only as themselves", async () => {
    const sql = "insert into jobs (posted_by,title,company,location) values ($1,'x','y','z')";
    await denied(as(db, STUDENT, sql, [STUDENT]));
    await denied(as(db, ALUM, sql, [OTHER]));
    assert.equal((await as(db, STUDENT, "delete from jobs")).affectedRows, 0);
  });
  test("applications are private, unique and notify the poster", async () => {
    const sql = "insert into job_applications (job_id,applicant_id,resume_url) values ($1,$2,$3)";
    await denied(as(db, ALUM, sql, [job, ALUM, ""]));
    await denied(as(db, STUDENT, sql, [job, STUDENT, `${ALUM}/cv.pdf`]));
    await as(db, STUDENT, sql, [job, STUDENT, `${STUDENT}/cv.pdf`]);
    await assert.rejects(as(db, STUDENT, sql, [job, STUDENT, ""]), /duplicate key/);
    assert.equal((await as(db, OTHER, "select * from job_applications")).rows.length, 0);
    assert.equal((await as(db, ALUM, "select * from job_applications")).rows.length, 1);
    assert.match((await as(db, ALUM, "select title from notifications where type='job'")).rows[0].title, /Stud Two applied/);
    assert.equal((await as(db, STUDENT, "update job_applications set status='Hired'")).affectedRows, 0);
  });
  test("resumes: owner and job poster only", async () => {
    await as(db, STUDENT, "insert into storage.objects (bucket_id,name) values ('resumes',$1)", [`${STUDENT}/cv.pdf`]);
    await denied(as(db, OTHER, "insert into storage.objects (bucket_id,name) values ('resumes',$1)", [`${STUDENT}/evil.pdf`]));
    const seen = async (u) => (await as(db, u, "select * from storage.objects")).rows.length;
    assert.deepEqual([await seen(STUDENT), await seen(ALUM), await seen(OTHER), await seen(null)], [1, 1, 0, 0]);
  });
  test("conversations are shared, and closed to outsiders", async () => {
    assert.equal((await as(db, STUDENT, "select get_or_create_conversation($1) id", [ALUM])).rows[0].id, convo);
    const sql = "insert into messages (conversation_id,sender_id,content) values ($1,$2,'hi')";
    await denied(as(db, OTHER, sql, [convo, OTHER]));
    await denied(as(db, STUDENT, sql, [convo, ALUM]));
    await as(db, ALUM, sql, [convo, ALUM]);
    assert.equal((await as(db, OTHER, "select * from messages")).rows.length, 0);
    assert.equal((await as(db, STUDENT, "select last_message from conversations")).rows[0].last_message, "hi");
    assert.equal((await as(db, ALUM, "update messages set is_read=true")).affectedRows, 0);
    assert.equal((await as(db, STUDENT, "update messages set is_read=true")).affectedRows, 1);
    await denied(as(db, STUDENT, "update messages set content='forged'"));
    await assert.rejects(as(db, ALUM, "select get_or_create_conversation($1)", [ALUM]), /does not exist/);
  });
  test("connections need the other person's consent", async () => {
    await denied(as(db, STUDENT, "insert into connections (user_id,friend_id,status) values ($1,$2,'accepted')", [STUDENT, ALUM]));
    await as(db, STUDENT, "insert into connections (user_id,friend_id) values ($1,$2)", [STUDENT, ALUM]);
    assert.equal((await as(db, STUDENT, "update connections set status='accepted'")).affectedRows, 0);
    await assert.rejects(as(db, ALUM, "insert into connections (user_id,friend_id) values ($1,$2)", [ALUM, STUDENT]), /duplicate key/);
    assert.equal((await as(db, OTHER, "select * from connections")).rows.length, 0);
    assert.equal((await as(db, ALUM, "update connections set status='accepted'")).affectedRows, 1);
    const count = async () => (await db.query("select connections_count c from profiles where id=$1", [STUDENT])).rows[0].c;
    assert.equal(await count(), 1);
    await as(db, STUDENT, "delete from connections");
    assert.equal(await count(), 0);
  });
  test("event attendance is counted once and past events are closed", async () => {
    const add = async (d) => (await db.query("insert into events (title,event_date) values ('E',current_date+$1::int) returning id", [d])).rows[0].id;
    const [next, past] = [await add(5), await add(-5)];
    const sql = "insert into event_attendance (event_id,profile_id) values ($1,$2)";
    await as(db, STUDENT, sql, [next, STUDENT]);
    await assert.rejects(as(db, STUDENT, sql, [next, STUDENT]), /duplicate key/);
    await denied(as(db, STUDENT, sql, [past, STUDENT]));
    await denied(as(db, STUDENT, "insert into events (title,event_date) values ('x',now())"));
    assert.equal((await db.query("select attendees_count c from events where id=$1", [next])).rows[0].c, 1);
  });
  test("posts, comments and notifications", async () => {
    const post = (await as(db, ALUM, "insert into posts (author_id,content) values ($1,'p') returning id", [ALUM])).rows[0].id;
    await denied(as(db, STUDENT, "insert into posts (author_id,content) values ($1,'fake')", [ALUM]));
    await as(db, STUDENT, "insert into post_comments (post_id,author_id,content) values ($1,$2,'c')", [post, STUDENT]);
    assert.equal((await db.query("select comments_count c from posts where id=$1", [post])).rows[0].c, 1);
    assert.equal((await as(db, STUDENT, "delete from posts")).affectedRows, 0);
    await denied(as(db, STUDENT, "insert into notifications (profile_id,title) values ($1,'spam')", [ALUM]));
    assert.equal((await as(db, STUDENT, "select * from notifications where profile_id=$1", [ALUM])).rows.length, 0);
    assert.ok((await as(db, ALUM, "update notifications set is_read=true")).affectedRows > 0);
  });
  test("flooding is stopped", async () => {
    await assert.rejects(async () => {
      for (let i = 0; i < 11; i++) {
        await as(db, OTHER, "insert into posts (author_id,content) values ($1,'spam')", [OTHER]);
        await as(db, OTHER, "delete from posts where author_id=$1", [OTHER]);
      }
    }, /too often/, "deleting must not reset the limit");
  });
  test("repeating a request cannot flood someone with notifications", async () => {
    for (let i = 0; i < 5; i++) {
      await as(db, OTHER, "insert into connections (user_id,friend_id) values ($1,$2)", [OTHER, ALUM]);
      await as(db, OTHER, "delete from connections");
    }
    const { rows } = await db.query("select count(*)::int c from notifications where profile_id=$1 and title like 'other wants%'", [ALUM]);
    assert.equal(rows[0].c, 1);
  });
  test("nobody can open conversations with everyone", async () => {
    await db.query("insert into auth.users select gen_random_uuid(), 'x'||i||'@example.test', '{}' from generate_series(1,40) i");
    await assert.rejects(as(db, OTHER, "select get_or_create_conversation(id) from profiles where id <> $1", [OTHER]), /too often/);
  });
  test("claiming someone's student ID does not block them", async () => {
    await signUp(db, id(4), "real@example.test", { full_name: "Real Owner", student_id: "011221001" });
  });
  test("Google sign-ups complete their details once", async () => {
    const sql = "select complete_profile('alumni','CSE','221','011 9')";
    await as(db, OTHER, sql);
    const { rows } = await db.query("select user_type, dept, batch, verified from profiles where id=$1", [OTHER]);
    assert.deepEqual(rows[0], { user_type: "alumni", dept: "CSE", batch: "221", verified: false });
    await assert.rejects(as(db, OTHER, sql), /already complete/);
    await assert.rejects(as(db, STUDENT, sql), /already complete/);
    // Someone verified before filling this in is not locked out, and cannot switch type.
    await signUp(db, id(5), "v@example.test", { user_type: "student" });
    await db.query("update profiles set verified=true where id=$1", [id(5)]);
    await as(db, id(5), sql);
    assert.deepEqual((await db.query("select user_type, dept from profiles where id=$1", [id(5)])).rows[0], { user_type: "student", dept: "CSE" });
    await denied(as(db, STUDENT, "select create_profile($1,'x','{}')", [STUDENT]));
    await denied(as(db, STUDENT, "select notify_member($1,'x','system')", [ALUM]));
  });
});

test("upgrade keeps data from the old schema", async () => {
  const db = await open();
  await db.exec(`
    create table profiles (id uuid primary key references auth.users(id) on delete cascade, name text not null, student_id text unique,
      user_type text check (user_type in ('alumni','student')) default 'student', dept text, batch text, job_title text, company text, location text, bio text,
      skills text[] default '{}', experience jsonb default '[]', education jsonb default '[]', achievements text[] default '{}', links jsonb default '{}',
      email text, phone text, profile_photo text, verified boolean default false, connections_count int default 0, created_at timestamptz default now(), updated_at timestamptz default now());
    create table messages (id uuid primary key default gen_random_uuid(), sender_id uuid references profiles(id), receiver_id uuid references profiles(id), content text not null, created_at timestamptz default now());
    create policy "Profiles viewable by all" on profiles for select using (true);
    create table jobs (id uuid primary key default gen_random_uuid(), posted_by uuid references profiles(id), title text not null, company text not null, location text not null,
      job_type text, category text, salary text, description text, posted_at timestamptz default now());
    create table job_applications (id uuid primary key default gen_random_uuid(), job_id uuid references jobs(id), applicant_id uuid references profiles(id), cover_letter text, resume_url text,
      status text default 'Applied', applied_at timestamptz default now(), unique (job_id, applicant_id));
    create policy "legacy read" on storage.objects for select using (bucket_id = 'resumes');
    create policy "legacy all" on storage.objects for all using (true);
    create policy "other bucket" on storage.objects for select using (bucket_id = 'brochures');
    insert into auth.users values ('${ALUM}','a@example.test','{"batch":"191"}'),('${STUDENT}','s@example.test','{}'),('${OTHER}','o@example.test','{"user_type":"alumni","dept":"EEE","batch":"181","student_id":"77"}');
    insert into profiles (id,name,email,phone,student_id,dept) values ('${ALUM}','A','a@example.test','017','1','Civil'),('${STUDENT}','S','s@example.test',null,'2','CSE');
    update profiles set bio = repeat('b', 5000), phone = repeat('9', 60) where id = '${STUDENT}';
    insert into jobs (posted_by,title,company,location) values ('${ALUM}','J','C','L');
    insert into job_applications (job_id,applicant_id,resume_url) select id,'${STUDENT}','https://x.supabase.co/storage/v1/object/public/resumes/old-cv.pdf' from jobs;
    insert into storage.objects (bucket_id,name) values ('resumes','old-cv.pdf');
    insert into messages (sender_id,receiver_id,content) values ('${ALUM}','${STUDENT}','one'),('${STUDENT}','${ALUM}','two');`);
  for (const m of [...migrations, ...migrations]) await db.exec(m);
  assert.deepEqual((await as(db, ALUM, "select email,phone,student_id from profile_private")).rows, [{ email: "a@example.test", phone: "017", student_id: "1" }]);
  assert.equal((await as(db, STUDENT, "select content from messages")).rows.length, 2);
  assert.equal((await db.query("select dept from profiles where id=$1", [ALUM])).rows[0].dept, "CE");
  assert.equal((await db.query("select count(*)::int c from profiles")).rows[0].c, 3);
  await denied(as(db, null, "select * from profiles"));
  // Leftover storage policies must not expose old resumes; poster and applicant keep access.
  const files = async (u) => (await as(db, u, "select name from storage.objects")).rows.length;
  assert.deepEqual([await files(ALUM), await files(STUDENT), await files(OTHER), await files(null)], [1, 1, 0, 0]);
  assert.equal((await db.query("select count(*)::int c from pg_policies where policyname='other bucket'")).rows[0].c, 1);
  // Details still in the signup data are recovered.
  assert.deepEqual((await db.query("select user_type, dept, batch from profiles where id=$1", [OTHER])).rows[0], { user_type: "alumni", dept: "EEE", batch: "181" });
  assert.equal((await db.query("select batch from profiles where id=$1", [ALUM])).rows[0].batch, "191");
  // A member whose old bio was too long can still be connected with.
  await as(db, ALUM, "insert into connections (user_id,friend_id) values ($1,$2)", [ALUM, STUDENT]);
  assert.equal((await as(db, STUDENT, "update connections set status='accepted'")).affectedRows, 1);
});
