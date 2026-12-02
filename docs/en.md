# Anycubic

Anycubic 3D printers on your local network: print progress, temperatures and print events in Gladys.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Anycubic** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

The integration talks to the printer **locally**, through the MQTT broker the printer runs in LAN mode. No Anycubic account or cloud token is needed.

1. Enable **LAN mode** on the printer. Warning: switching LAN mode on removes the printer from your Anycubic account, and switching it off does not restore it.
2. Open the **Configuration** tab of the integration and fill in:
   - **Printer address**: the IP address (or host name) of the printer;
   - **Printer device id**: the id that appears in the printer's MQTT topics (`.../printer/public/<model>/<device id>/...`);
   - **Broker port** (9883 by default), **Connection** (TLS by default) and, if the printer asks for them, the **MQTT user** and **password**.
3. Click **Test the connection** to check that the printer answers.

The printer serves one LAN client at a time: close other tools connected to it (Home Assistant, slicer) first.

## Usage

Once configured, the **Printer** device appears in the discovery list of Gladys. Add it: it exposes the print status, the progress (%), the remaining time, the nozzle and bed temperatures, the current layer and the file name. The values are pushed by the printer, no polling.

## Scenes and dashboards

Triggers:

- **Print started**: filter by printer; variable `file_name`.
- **Print ended**: filter by printer and result (finished, failed, cancelled); variables `file_name` and `result`.
- **Printer offline**: the connection to the printer is lost; variable `printer_name`.

Action:

- **Read the print status**: outputs `state`, `progress`, `remaining_minutes` and `online`, usable by the next actions of the scene.

Widget **Printer status**: print state, connection, progress gauge, nozzle and bed temperatures, and a button to test the connection.

## Limits

- Only the local connection is implemented: the Anycubic cloud, the ACE filament slots and the camera are not supported yet.
- The report format and the MQTT topics follow the Anycubic firmware as documented by the community; they were not checked against every model. Please report any printer whose values do not show up.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-anycubic/issues).
