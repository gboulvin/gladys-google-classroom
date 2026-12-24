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

### Fixed

- A Google server that never answers no longer blocks the integration for up to five minutes: every request now gives up after 15 seconds.

## [1.1.0] - 2026-12-04

### Added

- First version of the Google Classroom integration, created from the Gladys JavaScript template: read the open assignments of a student through the Google Classroom API (OAuth refresh token), with a device of three counters (open, due soon, overdue).
- Scene triggers `new_assignment` and `assignment_due_soon`, scene action `refresh_assignments`, dashboard widget `assignments`, and a "Test the connection" button.
- English, French, German and Spanish manifest texts, documentation and cover.

### Changed

- The integration is cloud only (`transports: ["cloud"]`).
- Integration SDK checked: `@gladysassistant/integration-sdk` 0.16.1 is already the latest version.

### Removed

- The template demo devices, the Open-Meteo weather example, and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-google-classroom/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-google-classroom/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-google-classroom/releases/tag/v1.1.0
