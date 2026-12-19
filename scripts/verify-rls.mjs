import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_TEST_URL?.trim();
const anonKey = process.env.SUPABASE_TEST_ANON_KEY?.trim();

if (!url || !anonKey) {
  console.log('[verify-rls] Skipped: SUPABASE_TEST_URL / SUPABASE_TEST_ANON_KEY are not configured.');
  process.exit(0);
}

const anon = createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// 1. Unauthenticated anon client must NOT read private profiles (where is_public = false)
const { data: privProfiles, error: profErr } = await anon
  .from('profiles')
  .select('id, is_public')
  .eq('is_public', false)
  .limit(5);
assert.equal(profErr, null, `Profiles query error: ${profErr?.message}`);
assert.equal(privProfiles?.length ?? 0, 0, 'Private profiles must never be readable by anon users');

// 2. Unauthenticated anon client must NOT insert arbitrary badge_awards
const { error: insertErr } = await anon.from('badge_awards').insert({
  user_id: '00000000-0000-0000-0000-000000000000',
  badge_id: 'first-steps',
});
assert.ok(insertErr !== null, 'Client-side INSERT into badge_awards must be rejected by RLS');

// 3. Unauthenticated anon client must NOT call sync_my_badges without auth.uid()
const { error: rpcErr } = await anon.rpc('sync_my_badges');
assert.ok(rpcErr !== null, 'Anonymous call to sync_my_badges must fail');

console.log('[verify-rls] Passed all Supabase anonymous RLS security checks.');
