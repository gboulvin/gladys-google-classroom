// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The handlers
// are registered BEFORE connect(); the work lives in src/.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { isConfigured, normalizeConfig } from './src/config.js';
import { resetTokenCache } from './src/classroom.js';
import { DEVICE_BLUEPRINTS, buildDiscoveredDevices, createPoller } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

const NOT_CONFIGURED = {
  en: 'Fill in the Google credentials in the configuration.',
  fr: 'Renseignez les identifiants Google dans la configuration.',
  de: 'Tragen Sie die Google-Zugangsdaten in der Konfiguration ein.',
  es: 'Rellene las credenciales de Google en la configuración.',
};

async function reportStatus(error) {
  if (error) {
    await gladys.setConnectionStatus(false, {
      en: 'Google Classroom is unreachable or refused the credentials.',
      fr: 'Google Classroom est injoignable ou a refusé les identifiants.',
      de: 'Google Classroom ist nicht erreichbar oder hat die Zugangsdaten abgelehnt.',
      es: 'Google Classroom no responde o rechazó las credenciales.',
    });
  } else if (!isConfigured(config)) {
    await gladys.setConnectionStatus(false, NOT_CONFIGURED);
  } else {
    await gladys.setConnectionStatus(true);
  }
}

// --- Discovery ---------------------------------------------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

// --- Polling: once a minute, the user's interval is applied by skipping ------
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  try {
    if (await pollDevice(gladys, device, config)) {
      await reportStatus();
      refreshWidgets(gladys);
    }
  } catch (err) {
    // Never log the config: it holds the secrets.
    logger.error(`Poll failed: ${err.message}`);
    await reportStatus(err).catch(() => {});
    throw err;
  }
});

// --- Manifest actions --------------------------------------------------------
for (const blueprint of DEVICE_BLUEPRINTS) {
  for (const [actionKey, handler] of Object.entries(blueprint.actions ?? {})) {
    gladys.onAction(actionKey, (fields) => handler(gladys, { fields, config }));
  }
}

// --- Scene actions -----------------------------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config }),
    );
  }
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  resetTokenCache();
  await reportStatus();
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
    await reportStatus();
    refreshWidgets(gladys);
  } catch (err) {
    logger.error(`Post-connection initialization failed: ${err.message}`);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, prüfen Sie die Logs der Integration.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Google Classroom integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
