# Anycubic

Impresoras 3D Anycubic en su red local: progreso, temperaturas y eventos de impresión en Gladys.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Anycubic** y haga clic en **Instalar**.
3. Espere a que el contenedor arranque: la integración aparece en la lista.

## Configuración

La integración habla con la impresora **en local**, mediante el broker MQTT que la impresora ejecuta en modo LAN. No hace falta cuenta de Anycubic ni token de la nube.

1. Active el **modo LAN** en la impresora. Atención: el modo LAN quita la impresora de su cuenta de Anycubic, y desactivarlo no la restaura.
2. Abra la pestaña **Configuración** de la integración y rellene:
   - **Dirección de la impresora**: su dirección IP (o nombre de host);
   - **Identificador de la impresora**: el que aparece en sus topics MQTT (`.../printer/public/<modelo>/<identificador>/...`);
   - **Puerto del broker** (9883 por defecto), **Conexión** (TLS por defecto) y, si la impresora los pide, el **usuario MQTT** y la **contraseña**.
3. Haga clic en **Probar la conexión** para comprobar que la impresora responde.

La impresora solo atiende a un cliente LAN a la vez: cierre antes otras herramientas conectadas (Home Assistant, slicer).

## Uso

Una vez configurado, el dispositivo **Impresora** aparece en la lista de descubrimiento de Gladys. Añádalo: expone el estado de impresión, el progreso (%), el tiempo restante, las temperaturas de la boquilla y de la cama, la capa actual y el nombre del archivo. La propia impresora envía los valores, sin consulta periódica.

## Escenas y paneles

Disparadores:

- **Impresión iniciada**: filtro por impresora; variable `file_name`.
- **Impresión terminada**: filtros por impresora y resultado (completada, fallida, cancelada); variables `file_name` y `result`.
- **Impresora sin conexión**: se pierde la conexión con la impresora; variable `printer_name`.

Acción:

- **Leer el estado de impresión**: salidas `state`, `progress`, `remaining_minutes` y `online`, utilizables por las siguientes acciones de la escena.

Widget **Estado de la impresora**: estado de impresión, conexión, indicador de progreso, temperaturas de la boquilla y de la cama, y un botón para probar la conexión.

## Límites

- Solo está implementada la conexión local: la nube de Anycubic, las ranuras de filamento ACE y la cámara aún no son compatibles.
- El formato de los informes y los topics MQTT siguen el firmware de Anycubic tal como lo documenta la comunidad; no se han verificado en todos los modelos. Avise de cualquier impresora cuyos valores no aparezcan.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-anycubic/issues).
