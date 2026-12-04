// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the
// received object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest `config_schema`.
export const DEFAULT_CONFIG = {
  client_id: '',
  client_secret: '',
  refresh_token: '',
  // Hours before a deadline at which an assignment counts as "due soon".
  due_soon_hours: 48,
  // Seconds between two reads of Google Classroom. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 900,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const text = (key) => String(raw[key] ?? DEFAULT_CONFIG[key]).trim();
  const number = (key) => {
    const value = Number(raw[key] ?? DEFAULT_CONFIG[key]);
    return Number.isFinite(value) && value > 0 ? value : DEFAULT_CONFIG[key];
  };
  return {
    ...DEFAULT_CONFIG,
    client_id: text('client_id'),
    client_secret: text('client_secret'),
    refresh_token: text('refresh_token'),
    due_soon_hours: number('due_soon_hours'),
    poll_frequency: number('poll_frequency'),
  };
}

/** True when the three OAuth values needed to reach Google are filled in. */
export function isConfigured(config) {
  return Boolean(config.client_id && config.client_secret && config.refresh_token);
}
