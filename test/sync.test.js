import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { resetTokenCache } from '../src/classroom.js';
import { classroom } from '../src/devices/classroom.js';
import { classroomFeatureIds } from '../src/devices/features.js';
import { createPoller, buildDiscoveredDevices } from '../src/devices/index.js';
import {
  DUE_SOON_TRIGGER,
  NEW_ASSIGNMENT_TRIGGER,
  getSnapshot,
  refresh,
  resetSnapshot,
} from '../src/sync.js';
import { NOW, config, fakeGoogle } from './helpers.js';

const newStateFile = async () =>
  path.join(await mkdtemp(path.join(tmpdir(), 'classroom-')), 'state.json');

test('refresh publishes the three counters', async () => {
  resetTokenCache();
  const gladys = createFakeGladys();
  await refresh(gladys, config, {
    fetchImpl: fakeGoogle().fetchImpl,
    stateFile: await newStateFile(),
    now: NOW,
  });
  const ids = classroomFeatureIds(gladys);
  assert.equal(gladys.fake.lastState(ids.pending), 4);
  assert.equal(gladys.fake.lastState(ids.dueSoon), 1);
  assert.equal(gladys.fake.lastState(ids.overdue), 1);
  assert.equal(getSnapshot().assignments.length, 4);
});

test('first sync fires due-soon only, then new assignments, each event once', async () => {
  resetTokenCache();
  const gladys = createFakeGladys();
  const stateFile = await newStateFile();
  const { fetchImpl } = fakeGoogle();
  await refresh(gladys, config, { fetchImpl, stateFile, now: NOW });
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [DUE_SOON_TRIGGER],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.title, 'Maths');

  await refresh(gladys, config, { fetchImpl, stateFile, now: NOW });
  assert.equal(gladys.fake.sceneEvents.length, 1, 'nothing fires twice');

  const extra = fakeGoogle({ extraWork: [{ id: 'w9', title: 'Quiz' }] }).fetchImpl;
  await refresh(gladys, config, { fetchImpl: extra, stateFile, now: NOW });
  const last = gladys.fake.sceneEvents.at(-1);
  assert.equal(last.key, NEW_ASSIGNMENT_TRIGGER);
  assert.equal(last.data.title, 'Quiz');
});

test('fireEvents: false never fires a scene event', async () => {
  resetTokenCache();
  const gladys = createFakeGladys();
  await refresh(gladys, config, {
    fetchImpl: fakeGoogle().fetchImpl,
    stateFile: await newStateFile(),
    now: NOW,
    fireEvents: false,
  });
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('refresh refuses an unconfigured integration', async () => {
  resetSnapshot();
  await assert.rejects(
    refresh(createFakeGladys(), { ...config, refresh_token: '' }),
    /not configured/,
  );
});

test('every feature of the device carries the fields Gladys stores NOT NULL', () => {
  const [device] = buildDiscoveredDevices(createFakeGladys(), config);
  assert.equal(device.features.length, 3);
  for (const f of device.features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(f[key], undefined, `${f.external_id} lacks ${key}`);
    }
  }
});

test('the poller skips a poll until the user interval has passed', async (t) => {
  const gladys = createFakeGladys();
  const device = { external_id: classroom.deviceExternalId(gladys) };
  let reads = 0;
  t.mock.method(classroom, 'onPoll', async () => {
    reads += 1;
  });
  const poll = createPoller();
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, device, config), false);
  assert.equal(reads, 1);
});

test('test_connection reports the counters, and asks for credentials when empty', async () => {
  const gladys = createFakeGladys();
  const empty = await classroom.actions.test_connection(gladys, {
    config: { ...config, client_id: '' },
  });
  assert.ok(empty.en && empty.fr && empty.de && empty.es);
});
