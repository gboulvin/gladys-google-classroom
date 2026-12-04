// -----------------------------------------------------------------------------
// Device: the student's Google Classroom account, with three counters of open
// assignments (all, due soon, overdue), refreshed by polling.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { isConfigured } from '../config.js';
import { refresh } from '../sync.js';
import { DEVICE_TYPE, classroomFeatureIds } from './features.js';

function counter(name, externalId) {
  return {
    name,
    external_id: externalId,
    category: DEVICE_FEATURE_CATEGORIES.COUNTER_SENSOR,
    type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
    min: 0,
    max: 1000,
    read_only: true,
    has_feedback: false,
    keep_history: true,
  };
}

export const classroom = {
  key: DEVICE_TYPE,

  // Scene triggers fired by the sync (checked against the manifest by the tests).
  sceneTriggers: ['new_assignment', 'assignment_due_soon'],

  deviceExternalId(gladys) {
    return classroomFeatureIds(gladys).device;
  },

  buildDevice(gladys) {
    const ids = classroomFeatureIds(gladys);
    return {
      name: 'Google Classroom',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        counter('Open assignments', ids.pending),
        counter('Assignments due soon', ids.dueSoon),
        counter('Overdue assignments', ids.overdue),
      ],
    };
  },

  // Manifest action: the "test the connection" button of the Configuration screen.
  actions: {
    async test_connection(gladys, { config }) {
      if (!isConfigured(config)) {
        return {
          en: 'Fill in the client ID, client secret and refresh token first.',
          fr: "Renseignez d'abord l'ID client, le secret client et le jeton d'actualisation.",
          de: 'Tragen Sie zuerst Client-ID, Client-Secret und Refresh-Token ein.',
          es: 'Primero rellene el ID de cliente, el secreto de cliente y el token de actualización.',
        };
      }
      const { pending, dueSoon, overdue } = await refresh(gladys, config, { fireEvents: false });
      return {
        en: `Connected: ${pending} open, ${dueSoon.length} due soon, ${overdue.length} overdue.`,
        fr: `Connecté : ${pending} à rendre, ${dueSoon.length} bientôt, ${overdue.length} en retard.`,
        de: `Verbunden: ${pending} offen, ${dueSoon.length} bald fällig, ${overdue.length} überfällig.`,
        es: `Conectado: ${pending} pendientes, ${dueSoon.length} próximas, ${overdue.length} vencidas.`,
      };
    },
  },

  async onPoll(gladys, config) {
    if (!isConfigured(config)) return;
    await refresh(gladys, config);
  },
};
