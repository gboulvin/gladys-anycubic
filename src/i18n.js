// Texts shown by the code (widget content, action messages), in the four
// languages of the manifest.

export const PRINT_STATE_LABELS = {
  idle: { en: 'Idle', fr: 'Au repos', de: 'Bereit', es: 'En reposo' },
  printing: { en: 'Printing', fr: "En cours d'impression", de: 'Druckt', es: 'Imprimiendo' },
  paused: { en: 'Paused', fr: 'En pause', de: 'Pausiert', es: 'En pausa' },
  finished: { en: 'Finished', fr: 'Terminée', de: 'Fertig', es: 'Terminada' },
  failed: { en: 'Failed', fr: 'Échouée', de: 'Fehlgeschlagen', es: 'Fallida' },
  cancelled: { en: 'Cancelled', fr: 'Annulée', de: 'Abgebrochen', es: 'Cancelada' },
};

export const UNKNOWN_STATE = {
  en: 'Unknown',
  fr: 'Inconnu',
  de: 'Unbekannt',
  es: 'Desconocido',
};

export const MESSAGES = {
  notConfigured: {
    en: 'Enter the printer address and id in the configuration first.',
    fr: "Renseignez d'abord l'adresse et l'identifiant de l'imprimante dans la configuration.",
    de: 'Geben Sie zuerst Adresse und ID des Druckers in der Konfiguration ein.',
    es: 'Introduzca primero la dirección y el identificador de la impresora en la configuración.',
  },
  reachable: {
    en: 'The printer broker answered: the connection works.',
    fr: "Le broker de l'imprimante a répondu : la connexion fonctionne.",
    de: 'Der Broker des Druckers hat geantwortet: Die Verbindung funktioniert.',
    es: 'El broker de la impresora respondió: la conexión funciona.',
  },
  unreachable: (reason) => ({
    en: `The printer did not answer (${reason}). Check the address, the port and LAN mode.`,
    fr: `L'imprimante n'a pas répondu (${reason}). Vérifiez l'adresse, le port et le mode LAN.`,
    de: `Der Drucker hat nicht geantwortet (${reason}). Prüfen Sie Adresse, Port und LAN-Modus.`,
    es: `La impresora no respondió (${reason}). Compruebe la dirección, el puerto y el modo LAN.`,
  }),
};
