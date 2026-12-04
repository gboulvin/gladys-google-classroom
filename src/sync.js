// -----------------------------------------------------------------------------
// Synchronisation: read Google Classroom, publish the counters, fire the scene
// triggers, and keep the last snapshot for the dashboard widget.
// -----------------------------------------------------------------------------

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { classroomFeatureIds } from './devices/features.js';
import { fetchAssignments, sortByDue, summarize } from './classroom.js';

const logger = createLogger({ name: 'sync' });

// Scene trigger keys, as declared in the manifest `scene_triggers`. Keys are
// forever: scenes store them.
export const NEW_ASSIGNMENT_TRIGGER = 'new_assignment';
export const DUE_SOON_TRIGGER = 'assignment_due_soon';

// The only writable location of the container.
const STATE_FILE = path.join(process.env.DATA_DIR ?? '/data', 'state.json');

// Last result, read by the widget and the scene action.
let snapshot = null;

export function getSnapshot() {
  return snapshot;
}

export function resetSnapshot() {
  snapshot = null;
}

async function loadState(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return null;
  }
}

async function saveState(file, state) {
  try {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(state));
  } catch (err) {
    // Losing it only means a possible duplicate event after a restart.
    logger.warn(`Cannot save the state: ${err.message}`);
  }
}

/**
 * Read Classroom and publish the result.
 *
 * `fireEvents: false` (scene action, test button) refreshes the counters only:
 * firing a scene event as a consequence of a received action could loop.
 * Events are fired for what is NEW since the previous sync; the very first
 * sync only records what exists, so installing does not trigger a flood.
 *
 * @param {object} gladys SDK instance
 * @param {object} config normalized config
 * @param {{ fireEvents?: boolean, fetchImpl?: Function, stateFile?: string, now?: number }} [options]
 */
export async function refresh(gladys, config, options = {}) {
  const { fireEvents = true, fetchImpl, stateFile = STATE_FILE, now = Date.now() } = options;
  if (!isConfigured(config)) {
    throw new Error('Google Classroom credentials are not configured');
  }
  const assignments = await fetchAssignments(config, fetchImpl);
  const { pending, dueSoon, overdue } = summarize(assignments, config, now);
  snapshot = { at: now, pending, dueSoon, overdue, assignments: sortByDue(assignments) };

  const externalIds = classroomFeatureIds(gladys);
  await gladys.publishStates([
    { device_feature_external_id: externalIds.pending, state: pending },
    { device_feature_external_id: externalIds.dueSoon, state: dueSoon.length },
    { device_feature_external_id: externalIds.overdue, state: overdue.length },
  ]);

  if (fireEvents) {
    const previous = await loadState(stateFile);
    const openIds = assignments.map((a) => a.id);
    const known = new Set(previous?.known ?? []);
    const notified = new Set(previous?.notified ?? []);
    if (previous) {
      for (const a of assignments.filter((x) => !known.has(x.id))) {
        await gladys.publishSceneEvent(NEW_ASSIGNMENT_TRIGGER, eventData(a));
      }
    }
    for (const a of dueSoon.filter((x) => !notified.has(x.id))) {
      // On the first sync too: a deadline in the next hours is worth a heads-up.
      await gladys.publishSceneEvent(DUE_SOON_TRIGGER, eventData(a, now));
      notified.add(a.id);
    }
    // Forget the closed assignments so the file does not grow forever.
    await saveState(stateFile, {
      known: openIds,
      notified: [...notified].filter((id) => openIds.includes(id)),
    });
  }
  return snapshot;
}

// Flat primitives only: the keys are the `fields` and `variables` of the triggers.
function eventData(assignment, now) {
  return {
    course: assignment.course,
    title: assignment.title,
    due_at: assignment.dueAt ?? '',
    hours_left:
      assignment.dueAt && now
        ? Math.round((Date.parse(assignment.dueAt) - now) / 360_000) / 10
        : null,
  };
}
