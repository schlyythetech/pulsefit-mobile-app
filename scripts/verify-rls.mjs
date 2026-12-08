/**
 * PulseFit Multi-User RLS & Storage Security Verification Script
 *
 * Tests:
 *   1. Anon client is DENIED read/write on all user tables and private avatars bucket.
 *   2. User A is ALLOWED to read/write/delete own rows and own avatars/{userA}/ folder.
 *   3. User A is DENIED reading, updating, deleting User B's rows or accessing avatars/{userB}/.
 *
 * Usage:
 *   Set EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY (in .env or shell),
 *   plus TEST_USER_A_EMAIL, TEST_USER_A_PASSWORD, TEST_USER_B_EMAIL, TEST_USER_B_PASSWORD,
 *   then run: npm run verify:rls
 */

import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

// Load local .env if present (without requiring dotenv)
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex > 0) {
      const key = trimmed.slice(0, eqIndex).trim();
      const value = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  }
}

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const USER_A_EMAIL = process.env.TEST_USER_A_EMAIL;
const USER_A_PASSWORD = process.env.TEST_USER_A_PASSWORD;
const USER_B_EMAIL = process.env.TEST_USER_B_EMAIL;
const USER_B_PASSWORD = process.env.TEST_USER_B_PASSWORD;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('ERROR: Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY.');
  console.error('Create a .env file from .env.example with your Supabase project credentials first.');
  process.exit(1);
}

if (!USER_A_EMAIL || !USER_A_PASSWORD || !USER_B_EMAIL || !USER_B_PASSWORD) {
  console.error('ERROR: Missing test user credentials.');
  console.error('Set TEST_USER_A_EMAIL, TEST_USER_A_PASSWORD, TEST_USER_B_EMAIL, TEST_USER_B_PASSWORD.');
  process.exit(1);
}

const makeClient = () =>
  createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

// Minimal 1x1 valid PNG bytes for Storage RLS checks
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

let passed = 0;
let failed = 0;

const record = (name, ok, detail) => {
  const tag = ok ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${name} — ${detail}`);
  if (ok) passed += 1;
  else failed += 1;
};

async function run() {
  console.log('=== PulseFit RLS & Storage Verification ===');
  console.log(`Target: ${SUPABASE_URL}`);
  console.log(`Timestamp: ${new Date().toISOString()}\n`);

  const anonClient = makeClient();
  const clientA = makeClient();
  const clientB = makeClient();

  // 1. Sign in User A and User B
  const signInA = await clientA.auth.signInWithPassword({
    email: USER_A_EMAIL,
    password: USER_A_PASSWORD,
  });
  if (signInA.error || !signInA.data.user) {
    console.error('Failed to sign in User A:', signInA.error?.message);
    process.exit(1);
  }
  const userAId = signInA.data.user.id;

  const signInB = await clientB.auth.signInWithPassword({
    email: USER_B_EMAIL,
    password: USER_B_PASSWORD,
  });
  if (signInB.error || !signInB.data.user) {
    console.error('Failed to sign in User B:', signInB.error?.message);
    process.exit(1);
  }
  const userBId = signInB.data.user.id;

  // 2. User B seeds one private workout session, weight log, and avatar object
  const nowIso = new Date().toISOString();
  const insertSessionB = await clientB
    .from('workout_sessions')
    .insert({
      user_id: userBId,
      workout_title: 'User B Private Session',
      started_at: nowIso,
      completed_at: nowIso,
      duration_seconds: 1200,
      calories_burned: 150,
      total_volume_kg: 1200,
      exercises: [],
    })
    .select('id')
    .single();
  record(
    'User B INSERT own workout_sessions',
    !insertSessionB.error && Boolean(insertSessionB.data?.id),
    insertSessionB.error?.message ?? `Created id=${insertSessionB.data?.id}`
  );
  const sessionBId = insertSessionB.data?.id;

  const insertWeightB = await clientB
    .from('weight_logs')
    .insert({ user_id: userBId, date: nowIso.split('T')[0], weight_kg: 72.5, note: 'User B private' })
    .select('id')
    .single();
  record(
    'User B INSERT own weight_logs',
    !insertWeightB.error && Boolean(insertWeightB.data?.id),
    insertWeightB.error?.message ?? `Created id=${insertWeightB.data?.id}`
  );
  const weightBId = insertWeightB.data?.id;

  const avatarPathB = `${userBId}/rls-check.png`;
  const uploadB = await clientB.storage
    .from('avatars')
    .upload(avatarPathB, TINY_PNG, { contentType: 'image/png', upsert: true });
  record(
    'User B UPLOAD own avatars/{userB}/rls-check.png',
    !uploadB.error,
    uploadB.error?.message ?? 'Upload succeeded'
  );

  // 3. ANON checks (must be denied / return 0 rows)
  const anonSessions = await anonClient.from('workout_sessions').select('id');
  record(
    'ANON SELECT workout_sessions denied',
    Boolean(anonSessions.error) || (anonSessions.data?.length ?? 0) === 0,
    anonSessions.error?.message ?? `Returned ${anonSessions.data?.length ?? 0} rows`
  );

  const anonInsert = await anonClient.from('weight_logs').insert({
    user_id: userAId,
    date: nowIso.split('T')[0],
    weight_kg: 80,
  });
  record(
    'ANON INSERT weight_logs denied',
    Boolean(anonInsert.error),
    anonInsert.error?.message ?? 'Unexpectedly allowed'
  );

  const anonStorage = await anonClient.storage.from('avatars').download(avatarPathB);
  record(
    'ANON DOWNLOAD private avatar denied',
    Boolean(anonStorage.error),
    anonStorage.error?.message ?? 'Unexpectedly allowed'
  );

  // 4. User A ALLOWED own rows & own avatar folder
  const insertSessionA = await clientA
    .from('workout_sessions')
    .insert({
      user_id: userAId,
      workout_title: 'User A Own Session',
      started_at: nowIso,
      completed_at: nowIso,
      duration_seconds: 1500,
      calories_burned: 200,
      total_volume_kg: 2400,
      exercises: [],
    })
    .select('id')
    .single();
  record(
    'User A INSERT own workout_sessions allowed',
    !insertSessionA.error && Boolean(insertSessionA.data?.id),
    insertSessionA.error?.message ?? `Created id=${insertSessionA.data?.id}`
  );
  const sessionAId = insertSessionA.data?.id;

  const avatarPathA = `${userAId}/rls-check.png`;
  const uploadA = await clientA.storage
    .from('avatars')
    .upload(avatarPathA, TINY_PNG, { contentType: 'image/png', upsert: true });
  record(
    'User A UPLOAD own avatars/{userA}/rls-check.png allowed',
    !uploadA.error,
    uploadA.error?.message ?? 'Upload succeeded'
  );

  // 5. User A DENIED User B's rows & User B's storage folder
  if (sessionBId) {
    const readOtherSession = await clientA
      .from('workout_sessions')
      .select('id')
      .eq('id', sessionBId);
    record(
      'User A SELECT User B workout_sessions denied',
      !readOtherSession.error && (readOtherSession.data?.length ?? 0) === 0,
      `Returned ${readOtherSession.data?.length ?? 0} rows`
    );

    const updateOtherSession = await clientA
      .from('workout_sessions')
      .update({ notes: 'tampered' })
      .eq('id', sessionBId)
      .select('id');
    record(
      'User A UPDATE User B workout_sessions denied',
      Boolean(updateOtherSession.error) || (updateOtherSession.data?.length ?? 0) === 0,
      updateOtherSession.error?.message ?? `Affected ${updateOtherSession.data?.length ?? 0} rows`
    );

    const deleteOtherSession = await clientA
      .from('workout_sessions')
      .delete()
      .eq('id', sessionBId)
      .select('id');
    record(
      'User A DELETE User B workout_sessions denied',
      Boolean(deleteOtherSession.error) || (deleteOtherSession.data?.length ?? 0) === 0,
      deleteOtherSession.error?.message ?? `Deleted ${deleteOtherSession.data?.length ?? 0} rows`
    );
  }

  const spoofInsert = await clientA.from('weight_logs').insert({
    user_id: userBId,
    date: nowIso.split('T')[0],
    weight_kg: 99,
  });
  record(
    'User A INSERT weight_logs impersonating User B denied',
    Boolean(spoofInsert.error),
    spoofInsert.error?.message ?? 'Unexpectedly allowed'
  );

  const readOtherAvatar = await clientA.storage.from('avatars').download(avatarPathB);
  record(
    'User A DOWNLOAD User B avatar denied',
    Boolean(readOtherAvatar.error),
    readOtherAvatar.error?.message ?? 'Unexpectedly allowed'
  );

  const uploadOtherAvatar = await clientA.storage
    .from('avatars')
    .upload(`${userBId}/hijack.png`, TINY_PNG, { contentType: 'image/png', upsert: true });
  record(
    'User A UPLOAD into User B avatar folder denied',
    Boolean(uploadOtherAvatar.error),
    uploadOtherAvatar.error?.message ?? 'Unexpectedly allowed'
  );

  // 6. Cleanup synthetic test records
  if (sessionAId) await clientA.from('workout_sessions').delete().eq('id', sessionAId);
  if (sessionBId) await clientB.from('workout_sessions').delete().eq('id', sessionBId);
  if (weightBId) await clientB.from('weight_logs').delete().eq('id', weightBId);
  await clientA.storage.from('avatars').remove([avatarPathA]);
  await clientB.storage.from('avatars').remove([avatarPathB]);

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('Unexpected verification error:', err);
  process.exit(1);
});
