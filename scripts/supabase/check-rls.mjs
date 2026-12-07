// Checks row level security on a Supabase project (plan 0.6, «RLS перевірено тестом»): two
// anonymous accounts, and neither may read or change the other's rows.
//
//   npm run db:check-rls            reads SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY from .env.local
//
// Uses only the publishable key, as the app does. Each run leaves two anonymous accounts behind;
// on the development project that is harmless.
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (for example in .env.local).');
  process.exit(1);
}

const memoryStorage = () => {
  const values = new Map();
  return {
    getItem: k => values.get(k) ?? null,
    setItem: (k, v) => void values.set(k, v),
    removeItem: k => void values.delete(k),
  };
};

const anonymousAccount = async () => {
  const client = createClient(url, key, {
    auth: { storage: memoryStorage(), persistSession: true, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.signInAnonymously();
  if (error) throw error;
  return { client, id: data.user.id };
};

// A refused request is as safe as one that touches nothing: since the later migrations revoke
// the privilege itself, Postgres answers «permission denied» (42501) before RLS is asked.
const DENIED = '42501';
const deniedOrEmpty = result =>
  result.error ? result.error.code === DENIED : result.data.length === 0;

const failures = [];
const check = (name, isOk, detail = '') => {
  console.log(`${isOk ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!isOk) failures.push(name);
};

const a = await anonymousAccount();
const b = await anonymousAccount();

for (const [table, idColumn] of [
  ['profiles', 'id'],
  ['user_preferences', 'user_id'],
]) {
  const own = await a.client.from(table).select('*').eq(idColumn, a.id);
  check(
    `${table}: the owner reads their row`,
    !own.error && own.data.length === 1,
    own.error?.message,
  );

  const others = await a.client.from(table).select('*').eq(idColumn, b.id);
  check(`${table}: another account's row is invisible`, !others.error && others.data.length === 0);

  const all = await a.client.from(table).select(idColumn);
  check(`${table}: a full read returns only the owner's row`, !all.error && all.data.length === 1);

  const update = await a.client
    .from(table)
    .update({ updated_at: new Date().toISOString() })
    .eq(idColumn, b.id)
    .select();
  check(
    `${table}: another account's row cannot be changed`,
    !update.error && update.data.length === 0,
  );

  const insert = await a.client.from(table).insert({ [idColumn]: b.id });
  check(`${table}: the client cannot insert rows`, Boolean(insert.error));

  const remove = await a.client.from(table).delete().eq(idColumn, a.id).select();
  const kept = await a.client.from(table).select(idColumn).eq(idColumn, a.id);
  check(
    `${table}: the client cannot delete rows`,
    deniedOrEmpty(remove) && !kept.error && kept.data.length === 1,
    remove.error && remove.error.code !== DENIED ? remove.error.message : '',
  );
}

const anonymousClient = createClient(url, key, { auth: { persistSession: false } });
const signedOut = await anonymousClient.from('profiles').select('id');
check('profiles: nothing without an account', deniedOrEmpty(signedOut), signedOut.error?.message);

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed.`);
  process.exit(1);
}
console.log('\nRLS holds.');
