import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { resetTokenCache } from '../src/classroom.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { refresh } from '../src/sync.js';
import { ASSIGNMENTS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { NOW, config, fakeGoogle } from './helpers.js';

const gladys = createFakeGladys();
const widget = WIDGETS[ASSIGNMENTS_WIDGET];
const getContent = (cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

test('an unconfigured widget asks for the configuration, in a valid content', async () => {
  const content = await getContent(normalizeConfig());
  assert.deepEqual(validateWidgetContent(content), []);
});

test('the widget lists the assignments and its live tiles are published features', async () => {
  resetTokenCache();
  await refresh(gladys, config, { fetchImpl: fakeGoogle().fetchImpl, fireEvents: false, now: NOW });
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'card-list'));
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  for (const tile of content.components.filter((c) => c.device_feature)) {
    assert.ok(featureIds.has(tile.device_feature));
  }
});

test('the refresh button is handled and answers a short toast', async (t) => {
  resetTokenCache();
  t.mock.method(globalThis, 'fetch', fakeGoogle().fetchImpl);
  const message = await widget.action(gladys, {
    actionKey: 'refresh',
    params: {},
    settings: {},
    config,
  });
  assert.ok(message.en.length <= 200);
});

test('an unknown widget action fails', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
