import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildMockQuiz, createMockProvider } from '../.expo/unit/app/src/services/mock-provider.js';
import { createSupabaseProvider } from '../.expo/unit/app/src/services/supabase-provider.js';
import { createAttemptRepository } from '../.expo/unit/app/src/storage/attempt-repository.js';
import { colomboDate, formatQuizDate, isQuizDate, nextColomboMidnight } from '../.expo/unit/app/src/utils/date.js';
import { isQuiz, isQuizAnswers, isQuizResult } from '../.expo/unit/app/src/utils/validation.js';
import { canNavigate, embedUrl, playerPage, playerEvent } from '../.expo/unit/app/src/features/video/player-config.js';

const date = '2026-11-27';
const fixed = () => new Date('2026-11-27T12:00:00Z');
const demo = () => createMockProvider(fixed);
const tamil = /[\u0B80-\u0BFF]/u;

class Storage {
  values = new Map();
  async getItem(key) { return this.values.get(key) ?? null; }
  async setItem(key, value) { this.values.set(key, value); }
  async getAllKeys() { return [...this.values.keys()]; }
}

for (const grade of [4, 5]) {
  test(`grade ${grade}: 20 Tamil questions with four choices and one marked answer`, () => {
    const { quiz, solutions } = buildMockQuiz(grade, date);
    assert(isQuiz(quiz));
    assert.equal(quiz.questions.length, 20);
    assert.equal(quiz.grade, grade);
    assert.equal(Object.keys(solutions).length, 20);
    assert.doesNotMatch(JSON.stringify(quiz), /correctOptionId|explanation|youtubeId/);
    for (const question of quiz.questions) {
      assert.match(question.text, tamil);
      assert.equal(new Set(question.options.map((option) => option.text)).size, 4);
      const solution = solutions[question.id];
      assert.equal(question.options.filter((option) => option.id === solution.correctOptionId).length, 1);
      assert.match(solution.explanation, tamil);
      assert.equal(solution.youtubeId, null);
    }
  });
}

test('validation rejects malformed quizzes, duplicate options and invalid answer membership', () => {
  const { quiz } = buildMockQuiz(4, date);
  const [first, second, ...rest] = quiz.questions;
  assert.equal(isQuiz({ ...quiz, grade: null }), false);
  assert.equal(isQuiz({ ...quiz, questions: quiz.questions.slice(0, 4) }), false);
  assert.equal(isQuiz({ ...quiz, questions: quiz.questions.slice(0, 5) }), true);
  assert.equal(isQuiz({ ...quiz, questions: [first, first, ...rest] }), false);
  assert.equal(isQuiz({ ...quiz, questions: [{ ...first, options: [first.options[0], ...first.options.slice(0, 3)] }, second, ...rest] }), false);
  assert.equal(isQuizAnswers(quiz, { [first.id]: second.options[0].id }), false);
  assert.equal(isQuizAnswers(quiz, { unknown: first.options[0].id }), false);
});

test('mock marking gives accurate correct, incorrect and unanswered counts and validates result integrity', async () => {
  const provider = demo();
  const { quiz, solutions } = buildMockQuiz(4, date);
  const [first, second] = quiz.questions;
  const answers = { [first.id]: solutions[first.id].correctOptionId, [second.id]: second.options.find((option) => option.id !== solutions[second.id].correctOptionId).id };
  const submission = { grade: 4, quizId: quiz.id, answers };
  const score = await provider.submit(submission);
  assert.deepEqual([score.correct, score.incorrect, score.unanswered, score.percentage], [1, 1, 18, 5]);
  assert.deepEqual(score.reviews.slice(0, 3).map((review) => review.status), ['correct', 'incorrect', 'unanswered']);
  assert(isQuizResult(quiz, answers, score));
  assert.equal(isQuizResult(quiz, answers, { ...score, percentage: 6 }), false);
  assert.equal(isQuizResult(quiz, answers, { ...score, reviews: [...score.reviews].reverse() }), false);
  const perfect = Object.fromEntries(Object.entries(solutions).map(([id, solution]) => [id, solution.correctOptionId]));
  assert.equal((await provider.submit({ ...submission, answers: perfect })).percentage, 100);
  await assert.rejects(provider.submit({ ...submission, answers: { [first.id]: second.options[0].id } }), { code: 'invalid' });
  await assert.rejects(provider.submit({ ...submission, grade: 5 }), { code: 'unavailable' });
});

test('Colombo midnight switches the daily quiz regardless of the device time zone', async () => {
  const edge = new Date('2026-12-31T18:30:00.000Z');
  let now = new Date(edge.getTime() - 1);
  assert.equal(colomboDate(now), '2026-12-31');
  assert.equal(colomboDate(edge), '2027-01-01');
  assert.equal(nextColomboMidnight(now), edge.getTime());
  const label = formatQuizDate('2027-01-01');
  assert.match(label, /வெள்ளி/u);
  assert.match(label, /\b1\b.*ஜனவரி.*2027/u);
  assert.equal(isQuizDate('2027-02-30'), false);
  const provider = createMockProvider(() => now);
  const old = await provider.getDailyQuiz(4);
  now = edge;
  const fresh = await provider.getDailyQuiz(4);
  assert.notEqual(old.id, fresh.id);
  await assert.rejects(provider.submit({ grade: 4, quizId: old.id, answers: {} }), { code: 'unavailable' });
});

test('production uses only the shared Supabase RPCs and preserves availability and network errors', async () => {
  const { quiz } = buildMockQuiz(4, date);
  const published = { ...quiz, id: '11111111-2222-3333-4444-555555555555', demo: false };
  const requests = [];
  let next = { data: published, error: null, status: 200 };
  const provider = createSupabaseProvider(async (...call) => { requests.push(call); return next; });
  const available = await provider.getDailyQuiz(4);
  assert.equal(available.id, published.id);
  assert.doesNotMatch(JSON.stringify(available), /correctOptionId|explanation|youtubeId/);
  assert.deepEqual(requests.pop(), ['get_daily_quiz', { p_grade: 4 }]);

  next = { data: null, error: null, status: 200 };
  assert.equal(await provider.getDailyQuiz(5), null);
  const submission = { grade: 4, quizId: published.id, answers: {} };
  next = { data: null, error: { code: 'P0002' }, status: 404 };
  await assert.rejects(provider.submit(submission), { code: 'unavailable' });
  assert.deepEqual(requests.pop(), ['submit_daily_quiz', { p_grade: 4, p_quiz_id: published.id, p_answers: {} }]);

  next = { data: null, error: {}, status: 0 };
  await assert.rejects(provider.getDailyQuiz(4), { code: 'network' });
  await assert.rejects(provider.submit(submission), { code: 'network' });
  next = { data: quiz, error: null, status: 200 };
  await assert.rejects(provider.getDailyQuiz(4), { code: 'invalid' });
});

test('the cached quiz and progress survive repository restart and stay separate per grade and mode', async () => {
  const storage = new Storage();
  const { quiz } = buildMockQuiz(4, date);
  const [first, second] = quiz.questions;
  const repository = createAttemptRepository(storage);
  assert.equal((await repository.cache(quiz)).status, 'ready');
  await Promise.all([
    repository.update(quiz, { questionId: first.id, optionId: first.options[0].id }),
    repository.update(quiz, { questionId: second.id, optionId: second.options[0].id }),
  ]);
  await repository.update(quiz, { questionId: first.id, optionId: first.options[1].id });
  await repository.update(quiz, { index: 7 });

  const reopened = createAttemptRepository(storage);
  const restored = await reopened.findDay(4, date, true);
  assert.equal(restored.status, 'in-progress');
  assert.equal(restored.index, 7);
  assert.deepEqual(restored.answers, { [first.id]: first.options[1].id, [second.id]: second.options[0].id });
  assert.deepEqual(restored.quiz.questions, quiz.questions);
  assert.equal(await reopened.findDay(4, date, false), null);
  assert.equal(await reopened.findDay(5, date, true), null);
  assert.equal(await reopened.findDay(4, '2026-11-28', true), null);
});

test('submission can be retried, is serialized and cannot be overwritten once completed', async () => {
  const storage = new Storage();
  const repository = createAttemptRepository(storage);
  const { quiz, solutions } = buildMockQuiz(5, date);
  const first = quiz.questions[0];
  const chosen = solutions[first.id].correctOptionId;
  await repository.update(quiz, { questionId: first.id, optionId: chosen });
  await assert.rejects(repository.complete(quiz, async () => { throw new Error('offline'); }), /offline/);
  assert.equal((await repository.read(5, date, quiz.id)).answers[first.id], chosen);

  let calls = 0;
  const mark = async (payload) => { calls++; return demo().submit(payload); };
  const [a, b] = await Promise.all([repository.complete(quiz, mark), repository.complete(quiz, mark)]);
  assert.equal(calls, 1);
  assert.deepEqual(a, b);
  assert.equal(a.status, 'completed');
  assert.equal(a.result.correct, 1);
  assert.deepEqual(await repository.update(quiz, { index: 9 }), a);
  assert.deepEqual(await createAttemptRepository(storage).read(5, date, quiz.id), a);
});

test('corrupt or older storage is discarded and storage failures prevent requests', async () => {
  const storage = new Storage();
  const { quiz } = buildMockQuiz(4, date);
  const repository = createAttemptRepository(storage);
  const key = `arivuchittu:v1:4:${date}:${quiz.id}`;
  storage.values.set(key, '{broken');
  assert.equal(await repository.read(4, date, quiz.id), null);
  storage.values.set(key, JSON.stringify({ version: 0, quiz }));
  assert.equal(await repository.read(4, date, quiz.id), null);
  storage.setItem = async () => { throw new Error('blocked'); };
  let sent = false;
  await assert.rejects(repository.complete(quiz, async () => { sent = true; }), { code: 'storage' });
  assert.equal(sent, false);
});

test('the video adapter only generates a privacy-enabled, non-autoplay player for a valid video ID', () => {
  // Public example from the YouTube IFrame API reference, used only as a test fixture.
  const example = 'M7lc1UVf-VE';
  const origin = 'https://lk.arivuchittu.scholarship';
  const url = embedUrl(example, origin);
  assert(url.startsWith('https://www.youtube-nocookie.com/embed/'));
  assert.equal(new URL(url).searchParams.get('autoplay'), '0');
  assert.equal(new URL(url).searchParams.get('hl'), 'ta');
  assert(canNavigate(url, origin, example));
  assert.equal(canNavigate('https://www.youtube-nocookie.com/watch?v=' + example, origin, example), false);
  assert.equal(canNavigate('https://example.com', origin, example), false);
  assert.equal(embedUrl('https://example.com'), null);
  assert.match(playerPage(example, origin), /onError.*send\('error'\)/);

  const watchUrl = embedUrl(example, origin, true);
  assert.equal(new URL(watchUrl).searchParams.get('autoplay'), '1');
  assert.equal(canNavigate(watchUrl, origin, example), false);
  assert.equal(canNavigate(url + '&autoplay=1', origin, example), false);
  assert.equal(canNavigate(watchUrl, origin, example, true), true);
  assert.equal(canNavigate(watchUrl.replace(example, 'AbC_12-xYz0'), origin, example, true), false);
  assert.match(playerPage(example, origin, true), /autoplay=1.*allow="autoplay;/);
});

test('repeated daily lookup skips key scans but sees subsequent writes and eviction', async () => {
  const storage = new Storage();
  let scans = 0;
  storage.getAllKeys = async () => { scans++; return [...storage.values.keys()]; };
  const repo = createAttemptRepository(storage);
  const { quiz } = buildMockQuiz(4, date);
  await repo.cache(quiz);
  await repo.findDay(4, date, true);
  await repo.update(quiz, { index: 3 });
  assert.equal((await repo.findDay(4, date, true)).index, 3);
  assert.equal(scans, 1);
  storage.values.clear();
  assert.equal(await repo.findDay(4, date, true), null);
  assert.equal(scans, 2);
});

test('transient HTTP failures are retryable for both quiz reads and submissions', async () => {
  for (const status of [0, 408, 429, 500, 503, 504, 401, 403]) {
    const provider = createSupabaseProvider(async () => ({ status, data: null, error: {} }));
    const code = [401, 403].includes(status) ? 'invalid' : 'network';
    await assert.rejects(provider.getDailyQuiz(4), { code });
    await assert.rejects(provider.submit({ grade: 4, quizId: '11111111-2222-3333-4444-555555555555', answers: {} }), { code });
  }
});

test('lost response and failed result write reuse one submission identity across restarts', async () => {
  const storage = new Storage();
  const { quiz } = buildMockQuiz(5, date);
  const first = quiz.questions[0];
  await createAttemptRepository(storage).update(quiz, { questionId: first.id, optionId: first.options[0].id });
  const committed = new Map();
  let calls = 0;
  const submit = async (payload) => {
    assert.ok(payload.attemptKey);
    assert.equal(payload.answers[first.id], first.options[0].id);
    if (!committed.has(payload.attemptKey)) committed.set(payload.attemptKey, await demo().submit(payload));
    if (++calls === 1) throw new Error('response lost');
    return committed.get(payload.attemptKey);
  };
  const complete = () => createAttemptRepository(storage).complete(quiz, submit);
  await assert.rejects(complete(), /response lost/);
  const save = storage.setItem.bind(storage);
  storage.setItem = async (key, value) => {
    if (JSON.parse(value).status === 'completed') throw new Error('disk full');
    await save(key, value);
  };
  await assert.rejects(complete(), { code: 'storage' });
  storage.setItem = save;
  assert.equal((await complete()).status, 'completed');
  await complete();
  assert.equal(calls, 3);
  assert.equal(committed.size, 1);
});

test('player distinguishes playback, buffering and errors and resumes at whole seconds', () => {
  const event = (event, info) => playerEvent(JSON.stringify({ event, info }));
  assert.equal(event('onReady').state, 'ready');
  assert.equal(event('onStateChange', 3).state, 'buffering');
  assert.equal(event('onError', 5).state, 'failed');
  assert.equal(event('infoDelivery', { errorCode: 100 }).state, 'failed');
  assert.equal(playerEvent('broken'), undefined);
  assert.equal(event('unknown'), undefined);
  const playing = event('infoDelivery', { playerState: 1, currentTime: 42.7 });
  assert.equal(playing.state, 'ready');
  const resume = embedUrl('M7lc1UVf-VE', 'https://fixture.invalid', true, playing.seconds);
  assert.equal(new URL(resume).searchParams.get('start'), '42');
  assert.equal(new URL(embedUrl('M7lc1UVf-VE', undefined, false, -1)).searchParams.has('start'), false);
});

test('pending submission survives termination, rejects changes and reconciles the original payload', async () => {
  const storage = new Storage();
  const { quiz } = buildMockQuiz(4, date);
  const q = quiz.questions[0];
  const first = createAttemptRepository(storage);
  await first.update(quiz, { questionId: q.id, optionId: q.options[0].id });
  let calls = 0;
  let original;
  const disconnect = async payload => {
    calls++;
    original = payload;
    throw new Error('connection lost');
  };
  const requests = await Promise.allSettled([first.complete(quiz, disconnect), first.complete(quiz, disconnect)]);
  assert.equal(calls, 1);
  assert(requests.every(r => r.status === 'rejected'));
  const reopened = createAttemptRepository(storage);
  await assert.rejects(reopened.update(quiz, { questionId: q.id, optionId: q.options[1].id }), { code: 'pending' });
  await reopened.update(quiz, { index: 1 });
  const result = await demo().submit(original);
  await assert.rejects(reopened.complete(quiz, async () => ({ ...result, grade: 5 })), { code: 'invalid' });
  const done = await reopened.complete(quiz, async payload => {
    assert.deepEqual(payload, original);
    return result;
  });
  assert.deepEqual(await reopened.update(quiz, { questionId: q.id, optionId: q.options[1].id }), done);
  assert.deepEqual(await reopened.complete(quiz, disconnect), done);
  assert.equal(calls, 1);
});

test('authentication denial and server conflict never rotate the pending key', async () => {
  const storage = new Storage();
  const { quiz } = buildMockQuiz(4, date);
  const published = { ...quiz, demo: false, id: '11111111-2222-3333-4444-555555555555' };
  const keys = new Set();
  for (const [status, code] of [[401, 'expired'], [403, 'denied'], [400, '22023']]) {
    const provider = createSupabaseProvider(async (_, args) => {
      keys.add(args.p_attempt_key);
      return { status, error: { code }, data: null };
    });
    await assert.rejects(createAttemptRepository(storage).complete(published, provider.submit), { code: 'invalid' });
  }
  assert.equal(keys.size, 1);
  assert(!keys.has(undefined));
});

test('past quizzes can be opened, resumed and completed for the registered grade', async () => {
  const provider = demo();
  const quizzes = await provider.listPastQuizzes(4);
  assert.equal(quizzes.length, 6);
  assert(quizzes.every(quiz => quiz.grade === 4 && quiz.quizDate < date));
  assert.equal(await provider.getPastQuiz(4, date), null);
  const quiz = await provider.getPastQuiz(4, quizzes[0].quizDate);
  const storage = new Storage();
  const repository = createAttemptRepository(storage);
  await repository.cache(await provider.getDailyQuiz(4));
  await repository.cache(await provider.getPastQuiz(5, quiz.quizDate));
  await repository.update(quiz, { questionId: quiz.questions[0].id, optionId: quiz.questions[0].options[0].id });
  const reopened = createAttemptRepository(storage);
  const saved = await reopened.listBefore(4, date, true);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].status, 'in-progress');
  const completed = await reopened.complete(quiz, provider.submitPast);
  assert.equal(completed.status, 'completed');
  assert.deepEqual(await reopened.listBefore(4, date, true), [completed]);
});

test('archive queries and past submissions use the signed-in client', async () => {
  const { quiz } = buildMockQuiz(4, '2026-11-26');
  const published = { ...quiz, id: '11111111-2222-3333-4444-555555555555', demo: false };
  const summary = { id: published.id, grade: 4, quizDate: published.quizDate, questionCount: 20 };
  const calls = [];
  const provider = createSupabaseProvider(async () => {
    throw new Error('Archive must not use the anonymous client');
  }, async (...call) => {
    calls.push(call);
    if (call[0] === 'list_past_quizzes') return { data: [summary], error: null, status: 200 };
    if (call[0] === 'get_past_quiz') return { data: published, error: null, status: 200 };
    return { data: { quizId: published.id }, error: null, status: 200 };
  });
  assert.deepEqual(await provider.listPastQuizzes(4, date), [summary]);
  assert.deepEqual(await provider.getPastQuiz(4, published.quizDate), published);
  await provider.submitPast({ grade: 4, quizId: published.id, answers: {} });
  assert.deepEqual(calls.map(call => call[0]), ['list_past_quizzes', 'get_past_quiz', 'submit_daily_quiz']);
  await assert.rejects(provider.listPastQuizzes(5, date), { code: 'invalid' });
});
