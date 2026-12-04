import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { resetTokenCache } from '../src/classroom.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { NOW, config, fakeGoogle } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

test('refresh_assignments returns the declared outputs and fires no scene event', async (t) => {
  resetTokenCache();
  const { fetchImpl } = fakeGoogle();
  t.mock.method(globalThis, 'fetch', fetchImpl);
  t.mock.method(Date, 'now', () => NOW);
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_assignments(gladys, { config });
  assert.deepEqual(outputs, { pending: 4, due_soon: 1, overdue: 1 });
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('trigger data only carries keys the triggers declare', async () => {
  resetTokenCache();
  const gladys = createFakeGladys();
  const { refresh } = await import('../src/sync.js');
  await refresh(gladys, config, {
    fetchImpl: fakeGoogle().fetchImpl,
    stateFile: path.join(await mkdtemp(path.join(tmpdir(), 'classroom-')), 'state.json'),
    now: NOW,
  });
  for (const event of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === event.key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const key of Object.keys(event.data)) assert.ok(declared.includes(key), key);
  }
});
