// -----------------------------------------------------------------------------
// Dashboard widgets (manifest `widgets`), keyed by the widget key.
//   get(gladys, { settings, language, units, config, monitor })
//   action(gladys, { actionKey, params, settings, config, monitor }) (optional)
// Contents are declarative (see the SDK README); live tiles reference the
// printer features, so they follow the published states without any polling.
// -----------------------------------------------------------------------------

import { WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { PRINT_STATES } from './anycubic/report.js';
import { testConnection } from './connection.js';
import { isConfigured } from './config.js';
import { FEATURE } from './devices/printer.js';
import { MESSAGES, PRINT_STATE_LABELS, UNKNOWN_STATE } from './i18n.js';

export const PRINTER_STATUS_WIDGET = 'printer_status';

const ACTIONS = { TEST_CONNECTION: 'test_connection' };

const STATE_COLORS = {
  [PRINT_STATES.IDLE]: WIDGET_COLORS.NEUTRAL,
  [PRINT_STATES.PRINTING]: WIDGET_COLORS.INFO,
  [PRINT_STATES.PAUSED]: WIDGET_COLORS.WARNING,
  [PRINT_STATES.FINISHED]: WIDGET_COLORS.SUCCESS,
  [PRINT_STATES.FAILED]: WIDGET_COLORS.DANGER,
  [PRINT_STATES.CANCELLED]: WIDGET_COLORS.WARNING,
};

export const WIDGETS = {
  [PRINTER_STATUS_WIDGET]: {
    async get(gladys, { config, monitor }) {
      if (!isConfigured(config)) {
        return { ttl_seconds: 60, components: [{ type: 'text', text: MESSAGES.notConfigured }] };
      }
      const ids = gladys.externalIds('printer', config.device_id);
      const snapshot = monitor.snapshot();
      const stateLabel = PRINT_STATE_LABELS[snapshot.state] ?? UNKNOWN_STATE;
      return {
        // The status rows are computed: the monitor nudges the widget (see
        // refreshWidgets) when they change; the TTL is a safety net.
        ttl_seconds: 120,
        components: [
          {
            type: 'status',
            items: [
              {
                label: { en: 'Print', fr: 'Impression', de: 'Druck', es: 'Impresión' },
                icon: 'printer',
                value: stateLabel,
                color: STATE_COLORS[snapshot.state] ?? WIDGET_COLORS.NEUTRAL,
              },
              {
                label: { en: 'Connection', fr: 'Connexion', de: 'Verbindung', es: 'Conexión' },
                icon: 'wifi',
                value: snapshot.online
                  ? { en: 'Online', fr: 'En ligne', de: 'Online', es: 'En línea' }
                  : { en: 'Offline', fr: 'Hors ligne', de: 'Offline', es: 'Sin conexión' },
                color: snapshot.online ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
              },
            ],
          },
          {
            type: 'gauge',
            label: { en: 'Progress', fr: 'Progression', de: 'Fortschritt', es: 'Progreso' },
            device_feature: ids.feature(FEATURE.PROGRESS),
          },
          {
            type: 'value',
            label: { en: 'Nozzle', fr: 'Buse', de: 'Düse', es: 'Boquilla' },
            icon: 'thermometer',
            device_feature: ids.feature(FEATURE.NOZZLE),
          },
          {
            type: 'value',
            label: { en: 'Bed', fr: 'Plateau', de: 'Druckbett', es: 'Cama' },
            icon: 'thermometer',
            device_feature: ids.feature(FEATURE.BED),
          },
          {
            type: 'button',
            label: {
              en: 'Test the connection',
              fr: 'Tester la connexion',
              de: 'Verbindung testen',
              es: 'Probar la conexión',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.TEST_CONNECTION },
          },
        ],
      };
    },

    async action(_gladys, { actionKey, config }) {
      if (actionKey === ACTIONS.TEST_CONNECTION) {
        return testConnection(config);
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
