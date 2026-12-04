// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest `key`.
// A scene action never fires a scene event itself (a scene bound to it would
// loop): it refreshes the counters and returns them as outputs.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refresh } from './sync.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async refresh_assignments(gladys, { config }) {
    logger.info('Scene action refresh_assignments');
    const { pending, dueSoon, overdue } = await refresh(gladys, config, { fireEvents: false });
    return { pending, due_soon: dueSoon.length, overdue: overdue.length };
  },
};
