# Changelog

All notable changes to this project. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versioning: [Semantic Versioning](https://semver.org/) (see docs/OPERATIONS.md → Versioning).
Store versions (`expo.version`) are listed in brackets.

## [Unreleased]

## [1.2.0] — 2026-11-30 (store: 1.0.2; quiz removal also as OTA on 1.0.1)

### Removed
- Theorie-Quiz removed from the student app at the school's request: all 238 questions and their images, the quiz, Tagesziel, Streak, Liga and Abzeichen screens, the "Quiz zu diesem Thema" button, the Theorie-Quiz/Liga tiles on Home, the Liga/Abzeichen cards and the streak chips on Home and Fortschritt. Theory topics, learning goals and official sources stay. Past quiz rounds stay in the database, so the admin performance page still shows them.

### Security
- Deactivated accounts lose access in the database immediately (restrictive RLS on every student table + documents storage, quiz and league functions). Before, only the app checked `is_active` on start-up. Login now says "account deactivated" instead of silently bouncing.
- Students the school creates (admin "add student", website intake form) get an e-mail with a one-time link to choose a password. Before, these accounts had no password and nobody told the student.
- Password-reset links: the web app only accepts login tokens from real recovery links on /reset-password, and the native reset screen only takes tokens with `type=recovery` (no signing a device into someone else's account with a crafted link).
- Sign-up: the per-e-mail limit only counts requests with a valid code, so nobody can lock a stranger out with junk requests.
- RSVP only for enrolled classes; students can only mark notifications read (no rewriting title/body/data); quiz rounds need at least 2 s per question since the last round (server clock).
- Admin: function errors (e-mail exists, rate limited, cannot delete admin, …) are shown as readable messages instead of "Edge Function returned a non-2xx status code"; converting an intake whose e-mail already has an account marks it done.

### Fixed
- Admin invites: one action at a time (no double e-mails from a second tap), bulk send/revoke for any selection size (sent in parts), revoked invites can't be selected, refreshes can't undo a revoke, copy falls back to showing the text. Server: invites are claimed in the database before mailing, so overlapping sends or retry runs never mail twice, and a revoke during a send is kept.
- Admin dashboard: shows "—" while loading instead of 0 / "all done". Invites page hides search and filters while there are no invites. Students and invites toolbars wrap on narrow desktops.

### Added
- Invites page in the same style: status cards that filter on tap (sent, signed up with sign-up rate, failed, not yet sent), search, status filters with counts, sorting, pagination, selection across pages with a bulk bar, compact row actions (send / copy / revoke) and a table of imported lists. Table on desktop, cards on phones. `?status=failed` preselects a filter; the dashboard links there.
- Admin sidebar navigation on desktop and tablets (from 1024 px), grouped into Students, Teaching, Communication and Settings; phones keep the native stack with the dashboard as the menu.
- Students list: search across name, e-mail, phone and code; filters with counts (active, deactivated, no package, no theory class); sorting; pagination with 10/25/50/100 per page. Table on desktop, cards on phones. `?filter=` preselects a filter.
- Dashboard: greeting, four headline numbers, a to-do list built from live data (sign-ups, undelivered invites, exams soon, students who need help, inactive students, students without a package), newest students and quick actions. To-do rows open the matching filtered list.

## [1.1.1] — 2026-11-11 (store: 1.0.1 + OTA)

### Changed
- Dependency updates within Expo SDK 54 (JavaScript only, no native changes): supabase-js 2.119.0 (app and edge functions), nativewind 4.2.7, react-native-css-interop 0.2.7, react-native-web 0.21.4, Babel 7.29.13, @types/node 22.20.5.

## [1.1.0] — 2026-11-11 (store: 1.0.1 + OTA)

### Added
- Student list import (xlsx, ods, csv, tsv, txt, paste) with preview, column mapping and import history.
- Personal student codes (kept from the file or generated), e-mail invites via Resend, invites screen.
- Admin performance dashboard with filters, CSV export and per-topic scores.
- Feature flags (kill switches) for invite e-mails, list import and the performance view.
- Delivery tracking for invite e-mails (Resend webhook: delivered / bounced / complained).
- Background retry queue for failed invite e-mails with exponential backoff.
- Append-only audit log of role, code, invite and settings changes.
- Shared rate limiting, idempotent imports (`Idempotency-Key`), structured JSON logs with request ids.
- CI (typecheck, unit, Deno, database security tests, Docker, bundle budget, dependency gate), uptime monitor, Dependabot, Dockerfile.

### Changed
- All edge functions use one hardened wrapper: consistent error codes and status codes, no internal error text to clients, timeouts, retries with backoff, circuit breaker, CORS allow-list, API version header.
- Supabase client requests time out (30 s API / 120 s storage) and carry a request id.
- Dates in file names and reminder ids use the German calendar day instead of UTC.

### Security
- Students can no longer change their own e-mail, streak, licence class, current topic or created date (mass assignment).
- Password reset only works right after opening a recovery link (no password change on an unlocked, signed-in device).
- Sign-out removes the device's push token.
- Account / student deletion also deletes stored documents (GDPR erasure).
- Uploaded document names are generated; the extension comes from the validated file type (path traversal).
- Secrets compared in constant time; 11 missing foreign-key indexes added.

## [1.0.1] — 2026-11-09
- Official source links + "not a government app" disclaimer, German lesson titles, layered lion mascot, admin back button.

## [1.0.0] — 2026-10-28
- First store release.
