# Changelog

All notable changes to Movy for Fire TV are documented here.

## 1.4.0 - 2026-12-22

- Added adaptive 720p, 1080p, and 4K TV scaling with resolution-aware overscan margins.
- Expanded D-pad focus support for modern web controls and improved Play/Resume startup focus.
- Added dedicated remote Play, Pause, Stop, Guide, and controller-button handling with repeat throttling.
- Added automatic recovery from Android WebView renderer crashes on low-memory TVs.
- Redesigned the native loading, connection-error, and retry interface for ten-foot viewing.
- Added Android round-icon support and documented Google TV compatibility.

## 1.3.0 - 2026-12-22

- Added a native connection-error screen and remote-friendly retry action.
- Added remote help, focus memory, safe-zone scrolling, buffering feedback, and minimal-remote key aliases.
- Made Back close in-page controls and dialogs before leaving the current page.
- Restored browsing state after activity recreation.
- Restricted top-level navigation to HTTPS pages on the Movy domain.
- Added host-policy unit tests, strict lint, and minified release builds.
- Added reproducible CI, signed GitHub Releases, and Fire TV install guidance.
- Added privacy, security, contribution, and open-source license documents.

## 1.2.6 - 2026-12-18

- Improved D-pad navigation and player controls for the current Movy site.
