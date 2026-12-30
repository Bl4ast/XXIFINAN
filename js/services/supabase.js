import { CONFIG } from '../config.js';
let client = null;
let user = null;
export const configured = () => Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_KEY);
export const connected = () => Boolean(user);
const check = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};
export async function init() {
  if (!configured()) return false;
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  client = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);
  user = check(await client.auth.getSession()).session?.user || null;
  return connected();
}
export async function signIn(email, password) {
  if (!client) await init();
  user = check(await client.auth.signInWithPassword({ email, password })).user;
}
export async function signOut() {
  await client?.auth.signOut();
  user = null;
}
async function all(table) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const page = check(await client.from(table).select('*').order('id').range(from, from + 999));
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}
export async function load() {
  const settings = check(await client.from('settings').select('doc').maybeSingle());
  if (!settings) return null;
  const tx = (await all('transactions')).map(({ user_id, ...t }) => t);
  const goals = (await all('goals')).map(({ user_id, saved, ...g }) => ({ ...g, current: saved }));
  return { ...settings.doc, tx, goals };
}
async function upsert(table, rows) {
  for (let i = 0; i < rows.length; i += 500) check(await client.from(table).upsert(rows.slice(i, i + 500), { onConflict: 'user_id,id' }));
}
export async function save({ tx, goals, ...doc }) {
  const user_id = user.id;
  await upsert('transactions', tx.map(t => ({ user_id, id: t.id, date: t.date, type: t.type, cents: t.cents, category: t.category, tags: t.tags, recurring: Boolean(t.recurring), inst: Boolean(t.inst), note: t.note || '' })));
  await upsert('goals', goals.map(g => ({ user_id, id: g.id, name: g.name, target: g.target, saved: g.current, deadline: g.deadline })));
  for (let i = 0; i < doc.removed.length; i += 100) {
    const ids = doc.removed.slice(i, i + 100);
    check(await client.from('transactions').delete().in('id', ids));
    check(await client.from('goals').delete().in('id', ids));
  }
  check(await client.from('settings').upsert({ user_id, doc }));
}
