import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, isConfigured } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the credentials and coerces numbers', () => {
  const config = normalizeConfig({
    client_id: ' id ',
    client_secret: 's',
    refresh_token: 't',
    due_soon_hours: '24',
    poll_frequency: '600',
  });
  assert.equal(config.client_id, 'id');
  assert.equal(config.due_soon_hours, 24);
  assert.equal(config.poll_frequency, 600);
  assert.ok(isConfigured(config));
});

test('normalizeConfig falls back to the default for an invalid number', () => {
  const config = normalizeConfig({ due_soon_hours: 'abc', poll_frequency: -5 });
  assert.equal(config.due_soon_hours, DEFAULT_CONFIG.due_soon_hours);
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
});

test('isConfigured needs the three credentials', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ client_id: 'a', client_secret: 'b' })), false);
});
