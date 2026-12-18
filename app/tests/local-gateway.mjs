// Dedicated local Supabase only. No writes, credential acquisition or remote hosts.
import assert from 'node:assert/strict';

const { QA_ANON_KEY, QA_EXPIRED_TOKEN, QA_LEARNER_TOKEN } = process.env;
if (!QA_ANON_KEY || !QA_EXPIRED_TOKEN || !QA_LEARNER_TOKEN) throw new Error('Local fixture credentials required');
async function status(path, token) {
  const result = await fetch('http://127.0.0.1:54321/rest/v1/' + path, {
    headers: { apikey: QA_ANON_KEY, ...(token && { Authorization: 'Bearer ' + token }) },
    redirect: 'error', signal: AbortSignal.timeout(5000),
  });
  await result.body?.cancel();
  return result.status;
}
for (const resource of ['scholarship_student_grades?select=grade', 'class_recordings?select=id&limit=1']) {
  assert.equal(await status(resource, QA_LEARNER_TOKEN), 200);
  assert.equal(await status(resource, QA_EXPIRED_TOKEN), 401);
  assert.equal(await status(resource, 'invalid.fixture.token'), 401);
  assert([401, 403].includes(await status(resource)));
}
console.log('Local gateway authentication checks passed');
