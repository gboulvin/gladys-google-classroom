import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dueToIso,
  fetchAssignments,
  resetTokenCache,
  sortByDue,
  summarize,
} from '../src/classroom.js';
import { NOW, config, fakeGoogle } from './helpers.js';

test('dueToIso converts UTC date and time, end of day without time, null without date', () => {
  assert.equal(
    dueToIso({ year: 2026, month: 3, day: 9 }, { hours: 8, minutes: 30 }),
    '2026-03-09T08:30:00.000Z',
  );
  assert.equal(dueToIso({ year: 2026, month: 3, day: 9 }), '2026-03-09T23:59:00.000Z');
  assert.equal(dueToIso(undefined), null);
});

test('fetchAssignments keeps the open assignments only', async () => {
  resetTokenCache();
  const { fetchImpl } = fakeGoogle();
  const list = await fetchAssignments(config, fetchImpl);
  assert.deepEqual(list.map((a) => a.id).sort(), ['c1:w1', 'c1:w2', 'c1:w4', 'c1:w5']);
  assert.equal(list[0].course, 'History');
});

test('the access token is reused between two reads', async () => {
  resetTokenCache();
  const { fetchImpl, calls } = fakeGoogle();
  await fetchAssignments(config, fetchImpl);
  await fetchAssignments(config, fetchImpl);
  assert.equal(calls.filter((u) => u.includes('oauth2')).length, 1);
});

test('refused credentials raise an error without leaking the secrets', async () => {
  resetTokenCache();
  const { fetchImpl } = fakeGoogle({ failToken: true });
  await assert.rejects(fetchAssignments(config, fetchImpl), (err) => {
    assert.match(err.message, /refused the credentials/);
    assert.ok(!err.message.includes('secret'));
    return true;
  });
});

test('summarize counts open, due soon and overdue; sortByDue puts no deadline last', async () => {
  resetTokenCache();
  const list = await fetchAssignments(config, fakeGoogle().fetchImpl);
  const { pending, dueSoon, overdue } = summarize(list, config, NOW);
  assert.equal(pending, 4);
  assert.deepEqual(
    dueSoon.map((a) => a.title),
    ['Maths'],
  );
  assert.deepEqual(
    overdue.map((a) => a.title),
    ['Essay'],
  );
  assert.deepEqual(
    sortByDue(list).map((a) => a.title),
    ['Essay', 'Maths', 'Project', 'Reading'],
  );
});

test('every Google request carries a deadline', async () => {
  resetTokenCache();
  const { fetchImpl, signals } = fakeGoogle();
  await fetchAssignments(config, fetchImpl);
  assert.ok(signals.length >= 2);
  for (const signal of signals) assert.ok(signal instanceof AbortSignal);
});
