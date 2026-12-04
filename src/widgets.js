// -----------------------------------------------------------------------------
// Dashboard widget: the next assignments and the counters.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { classroomFeatureIds } from './devices/features.js';
import { getSnapshot, refresh } from './sync.js';

const logger = createLogger({ name: 'widgets' });

export const ASSIGNMENTS_WIDGET = 'assignments';
const ACTIONS = { REFRESH: 'refresh' };

const NOT_CONFIGURED = {
  en: 'Configure Google Classroom first',
  fr: "Configurez d'abord Google Classroom",
  de: 'Google Classroom zuerst konfigurieren',
  es: 'Configure primero Google Classroom',
};

function badgeFor(assignment, now) {
  if (!assignment.dueAt) return null;
  const due = Date.parse(assignment.dueAt);
  if (due < now) {
    return {
      text: { en: 'Overdue', fr: 'En retard', de: 'Überfällig', es: 'Vencida' },
      color: WIDGET_COLORS.DANGER,
    };
  }
  return { text: assignment.dueAt.slice(0, 10), color: WIDGET_COLORS.WARNING };
}

export const WIDGETS = {
  [ASSIGNMENTS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${ASSIGNMENTS_WIDGET}`);
      if (!isConfigured(config)) {
        return {
          ttl_seconds: 300,
          components: [{ type: 'text', variant: 'body', text: NOT_CONFIGURED }],
        };
      }
      const ids = classroomFeatureIds(gladys);
      const snapshot = getSnapshot();
      const now = Date.now();
      const components = [
        // Live tiles follow the published states, with no TTL involved.
        {
          type: 'value',
          label: { en: 'Open', fr: 'À rendre', de: 'Offen', es: 'Pendientes' },
          icon: 'book-open',
          device_feature: ids.pending,
        },
        {
          type: 'value',
          label: { en: 'Due soon', fr: 'Bientôt', de: 'Bald fällig', es: 'Próximas' },
          icon: 'clock',
          device_feature: ids.dueSoon,
        },
        {
          type: 'value',
          label: { en: 'Overdue', fr: 'En retard', de: 'Überfällig', es: 'Vencidas' },
          icon: 'alert-triangle',
          device_feature: ids.overdue,
        },
      ];
      if (snapshot && snapshot.assignments.length > 0) {
        components.push({
          type: 'card-list',
          display: 'list',
          items: snapshot.assignments.slice(0, 8).map((a) => {
            const badge = badgeFor(a, now);
            return {
              title: a.title.slice(0, 60),
              subtitle: a.course,
              ...(a.dueAt ? { date: a.dueAt } : {}),
              ...(badge ? { badge } : {}),
              ...(a.link?.startsWith('https://')
                ? {
                    links: [
                      {
                        url: a.link,
                        label: { en: 'Open', fr: 'Ouvrir', de: 'Öffnen', es: 'Abrir' },
                      },
                    ],
                  }
                : {}),
            };
          }),
        });
      }
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${ASSIGNMENTS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        // No scene event from a tap: same rule as the scene action.
        const { pending } = await refresh(gladys, config, { fireEvents: false });
        return {
          en: `${pending} open assignment(s).`,
          fr: `${pending} devoir(s) à rendre.`,
          de: `${pending} offene Aufgabe(n).`,
          es: `${pending} tarea(s) pendiente(s).`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
