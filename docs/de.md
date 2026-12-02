# Anycubic

Anycubic-3D-Drucker im lokalen Netzwerk: Druckfortschritt, Temperaturen und Druckereignisse in Gladys.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Anycubic** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Die Integration spricht **lokal** mit dem Drucker, über den MQTT-Broker, den der Drucker im LAN-Modus betreibt. Weder ein Anycubic-Konto noch ein Cloud-Token ist nötig.

1. Aktivieren Sie den **LAN-Modus** am Drucker. Achtung: Der LAN-Modus entfernt den Drucker aus Ihrem Anycubic-Konto, und das Ausschalten stellt ihn nicht wieder her.
2. Öffnen Sie den Reiter **Konfiguration** der Integration und füllen Sie aus:
   - **Adresse des Druckers**: IP-Adresse (oder Hostname) des Druckers;
   - **Geräte-ID des Druckers**: die ID aus den MQTT-Topics des Druckers (`.../printer/public/<Modell>/<Geräte-ID>/...`);
   - **Broker-Port** (standardmäßig 9883), **Verbindung** (standardmäßig TLS) und, falls der Drucker sie verlangt, **MQTT-Benutzer** und **Passwort**.
3. Klicken Sie auf **Verbindung testen**, um zu prüfen, ob der Drucker antwortet.

Der Drucker bedient nur einen LAN-Client gleichzeitig: Schließen Sie zuerst andere verbundene Werkzeuge (Home Assistant, Slicer).

## Verwendung

Nach der Konfiguration erscheint das Gerät **Drucker** in der Geräteerkennung von Gladys. Fügen Sie es hinzu: Es zeigt Druckstatus, Fortschritt (%), Restzeit, Düsen- und Betttemperatur, aktuelle Schicht und Dateiname. Der Drucker sendet die Werte selbst, ohne zyklische Abfrage.

## Szenen und Dashboards

Auslöser:

- **Druck gestartet**: Filter nach Drucker; Variable `file_name`.
- **Druck beendet**: Filter nach Drucker und Ergebnis (fertig, fehlgeschlagen, abgebrochen); Variablen `file_name` und `result`.
- **Drucker offline**: Die Verbindung zum Drucker ist verloren; Variable `printer_name`.

Aktion:

- **Druckstatus lesen**: Ausgaben `state`, `progress`, `remaining_minutes` und `online`, nutzbar in den folgenden Aktionen der Szene.

Widget **Druckerstatus**: Druckzustand, Verbindung, Fortschrittsanzeige, Düsen- und Betttemperatur sowie eine Schaltfläche zum Testen der Verbindung.

## Einschränkungen

- Nur die lokale Verbindung ist umgesetzt: Die Anycubic-Cloud, die ACE-Filamentplätze und die Kamera werden noch nicht unterstützt.
- Berichtsformat und MQTT-Topics folgen der von der Community dokumentierten Anycubic-Firmware; sie wurden nicht an allen Modellen geprüft. Melden Sie jeden Drucker, dessen Werte nicht erscheinen.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Forum der Gladys-Community](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-anycubic/issues).
