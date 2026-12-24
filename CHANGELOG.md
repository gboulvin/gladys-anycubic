# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-02

### Added

- First version of the Anycubic integration, created from the Gladys JavaScript template.
- Local (LAN mode) connection to an Anycubic printer over its MQTT broker: print status, progress, remaining time, nozzle and bed temperatures, layer and file name.
- Scene triggers `print_started`, `print_finished` and `printer_offline`, scene action `get_print_status`, dashboard widget `printer_status` and the `test_connection` action.
- Manifest texts and documentation in English, French, German and Spanish.

### Removed

- The demonstration devices, scene entries, widget and weather driver of the template.

[Unreleased]: https://github.com/gboulvin/gladys-anycubic/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-anycubic/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-anycubic/releases/tag/v1.1.0
