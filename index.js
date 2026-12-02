// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The handlers
// are registered BEFORE connect(); the printer logic lives in src/.
//
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { isConfigured, normalizeConfig } from './src/config.js';
import { testConnection } from './src/connection.js';
import { buildDiscoveredDevices } from './src/devices/index.js';
import { PrinterMonitor } from './src/monitor.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// The printer pushes its reports: every change nudges the dashboard widgets.
const monitor = new PrinterMonitor(gladys, {
  onChange: () => refreshWidgets(gladys),
  onOnlineChange: (online) => {
    const message = online
      ? undefined
      : {
          en: 'The printer does not answer.',
          fr: "L'imprimante ne répond pas.",
          de: 'Der Drucker antwortet nicht.',
          es: 'La impresora no responde.',
        };
    gladys.setConnectionStatus(online, message).catch((err) => logger.error('Status failed', err));
  },
});

async function publishDevices() {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await publishDevices();
});

// --- Manifest action: button of the Configuration screen ---------------------
gladys.onAction('test_connection', () => testConnection(config));

// --- Scene actions and dashboard widgets --------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config, monitor }));
}
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config, monitor }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config, monitor }),
    );
  }
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await publishDevices();
  monitor.start(config);
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await publishDevices();
    monitor.start(config);
    // Application-level status: RUNNING does not mean the printer answers yet.
    await gladys.setConnectionStatus(false, {
      en: isConfigured(config)
        ? 'Waiting for the printer.'
        : 'Enter the printer address and id in the configuration.',
      fr: isConfigured(config)
        ? "En attente de l'imprimante."
        : "Renseignez l'adresse et l'identifiant de l'imprimante dans la configuration.",
      de: isConfigured(config)
        ? 'Warten auf den Drucker.'
        : 'Geben Sie Adresse und ID des Druckers in der Konfiguration ein.',
      es: isConfigured(config)
        ? 'Esperando a la impresora.'
        : 'Introduzca la dirección y el identificador de la impresora en la configuración.',
    });
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Die Initialisierung ist fehlgeschlagen, prüfen Sie die Logs der Integration.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.on('disconnected', () => {
  monitor.stop();
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  monitor.stop();
});

logger.info('Starting the Anycubic integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
