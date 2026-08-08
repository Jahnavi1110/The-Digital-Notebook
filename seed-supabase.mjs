/*
  One-time content seeder. Run locally after applying supabase/schema.sql:
  SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/seed-supabase.mjs

  SUPABASE_SECRET_KEY bypasses RLS. Never commit it or place it in config.js.
*/
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const url = process.env.SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY before running this script.');

const source = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const start = source.indexOf('const makeModule');
const end = source.indexOf('\nconst state');
if (start < 0 || end < 0) throw new Error('Could not locate the study-content block in app.js.');

const sandbox = {};
vm.runInNewContext(`${source.slice(start, end)}\nglobalThis.seedSubjects = subjects;`, sandbox, { filename: 'study-content.js' });
const content = sandbox.seedSubjects;

async function upsert(table, rows) {
  const response = await fetch(`${url.replace(/\/$/, '')}/rest/v1/${table}?on_conflict=id`, {
    method: 'POST',
    headers: {
      apikey: secret,
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal'
    },
    body: JSON.stringify(rows)
  });
  if (!response.ok) throw new Error(`${table} seed failed: ${await response.text()}`);
}

const subjectRows = content.map((subject, position) => ({
  id: subject.id, position, code: subject.code, short: subject.short, title: subject.title,
  color: subject.color, description: subject.description, updated_at: new Date().toISOString()
}));
const moduleRows = content.flatMap((subject) => subject.modules.map((module, position) => {
  const { id, title, summary, duration, ...moduleContent } = module;
  return { id, subject_id: subject.id, position, title, summary, duration, content: moduleContent, updated_at: new Date().toISOString() };
}));

await upsert('subjects', subjectRows);
await upsert('modules', moduleRows);
console.log(`Seeded ${subjectRows.length} subjects and ${moduleRows.length} study packs.`);
