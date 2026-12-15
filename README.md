# EyeGym

Store-distribution preparation, account differences and outstanding product-scope decisions are documented in [Store readiness](docs/STORE_READINESS.md). No native store build has been produced yet.

Use [distribution feature switches](docs/FEATURE_FLAGS.md) to configure `main`, `main_google` and `main_apple` through `config/features.json`.

A mobile-first, free eye-break PWA for gentle movement, relaxation and time away from the screen. English and Russian, offline spoken guidance, fourteen configurable exercises, five presets, custom programs and local activity history. No accounts, ads, analytics, backend or external runtime services.

EyeGym is a wellness tool, not medical treatment. It does not improve refractive error or treat eye disease. Stop with pain, dizziness, double vision or discomfort and seek professional advice. Massage prompts cover external temples, forehead and jaw only; no eye or eyelid pressure.

## Development

Use **Node 22.13 or newer** (the repository's `.nvmrc` selects Node 22). The system's original Node 20.17 is too old for the current build tools. With nvm-windows, install/select an up-to-date Node 22 before running these commands:

```sh
npm ci
npm run dev
```

Open the printed localhost URL. App data is specific to the browser and origin; development and production preview have separate data. HTTPS is required for installation and service workers except on localhost.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
npm run test:subpath
npm run preview
```

Browser tests serve the production build on port 4173. Chromium exercises service-worker caching and a complete offline session; mobile WebKit covers UI and session behavior. Playwright WebKit does not expose service workers, so installed iPhone offline verification must also be performed on a real device.

The subpath check builds into the ignored `dist-subpath` directory, serves port 4174, and verifies manifest scope, offline reload and Russian narration beneath `/EyeGym/` without changing `dist`.

## Application

- Home: starts your selected custom program (or first custom program), falling back to Quick Break only when no custom programs exist. Program creation, editing and home shortcut preferences live in Settings.
- Exercises: all fourteen exercises, individual starts, global inclusion and durations.
- Training: localized instructions, optional narration/countdown, bounded animated SVG guides and targets, pause/resume, previous/next, restart, direction reversal and best-effort fullscreen.
- Activity: local completion dates, weekly minutes, monthly calendar, history and streaks.
- Settings: language, system/light/dark theme, target preferences, sound/voice, reminders, exercise defaults, validated backup import/export and reset.

Durations accept 10–600 whole seconds. Program overrides take precedence over global exercise preferences, which take precedence over exercise defaults. Global disabling always excludes an exercise. Predefined program steps contain explicit durations to preserve their advertised initial totals; edit them using Customize. Massage is disabled globally by default. Configured program totals recalculate from enabled steps. An empty program cannot start. Configuration is frozen when a session begins.

Voice guidance is app-spoken audio, not microphone recognition. English and Russian WAV files are bundled and precached (approximately 12 MB total). Instructions play before timing starts. Text is always available, and users can explicitly start when audio is disabled or unavailable. Narration can be muted, replayed or previewed. Replay pauses training and requires explicit resume. Phase cues support eyes-closed and look-away exercises.

## Architecture

```text
src/app/                 app shell, shared local-data provider
src/components/          accessible controls, dialog, icons
src/core/                domain types, exercise definitions, trajectories,
                         session state machine, calendar statistics, unit tests
src/features/            home, library, activity, settings, program editor, training
src/i18n/                matching EN/RU UI and narration resources
src/services/            validated storage, audio adapter
public/                  local icons and bilingual WAV assets
scripts/                 reproducible Windows audio/icon generation
e2e/                     mobile Chromium and WebKit tests
docs/IMPLEMENTATION.md   milestones, decisions and acceptance criteria
```

The session engine has no React, DOM, storage or audio dependencies. It receives a monotonic clock, snapshots its resolved sequence, accounts for actual active time, and has terminal completion/cancellation states. The browser adapter handles visibility, focus loss, navigation, audio and persistence. Hidden/inactive apps pause; returning never automatically resumes.

Interrupted-session checkpoints are persisted on transitions and about every five active seconds. A reload recovers into a paused state. A hard browser/device termination may lose the last few seconds. A session contributes to statistics when the sequence ends with at least one fully completed exercise. Skips do not count as completed exercises, and all-skipped or cancelled sessions are not recorded. Restarted exercise time contributes to active time. Completion is deduplicated by session ID. Streaks use device-local completion dates; a streak may end today or yesterday.

Storage uses the versioned `eyegym.v1` localStorage key. Imports validate settings, exercise IDs, durations, programs, history, unique IDs and session structure before confirmed replacement. Unsupported versions are rejected rather than silently migrated. Import replaces data; it does not merge. Backups omit unfinished sessions. If storage is blocked/full, the app warns and continues in memory. Browser storage is not a permanent backup, and separate tabs do not synchronize in real time.

## Offline and installation

Service-worker registration happens in production builds. Keep the page online until **Ready for offline breaks** appears; then reload once before testing offline. The app precaches UI, translations, icons and all narration. New versions are offered outside training and activate only after the user selects Update app.

On iPhone, open the deployed HTTPS site in Safari → Share → Add to Home Screen. Launch from the home screen after caching. On Android, use the browser's Install app/Add to Home screen command. Desktop installation is available in browsers that support it. Fullscreen is optional and may be unavailable on iPhone; installed standalone mode provides the intended experience.

Timers and audio do not run reliably in the background. This app pauses rather than counting hidden time. Reminders work only while the app is visible and active; there are no scheduled background notifications. Browser/OS storage eviction can remove offline assets. Device audio policies may require another user gesture after an interruption; written instructions remain usable.

## GitHub Pages

Enable **Settings → Pages → Source: GitHub Actions**. The workflow runs lint, types, unit and mobile browser tests before uploading/deploying the static output. Pull requests check without deploying. The repository name is the default base path. Set repository Actions variable `BASE_PATH` to `/` for a custom/root domain, or a trailing-slash repository path such as `/EyeGym/`. A manual workflow run can override that value.

Root build:

```sh
npm run build
```

Repository-subpath build in PowerShell:

```powershell
$env:BASE_PATH = '/EyeGym/'
npm run build
Remove-Item Env:BASE_PATH
```

In a POSIX shell use `BASE_PATH=/EyeGym/ npm run build`. Hash routing avoids server-side rewrite requirements. Manifest scope/start URL, service worker and all local assets honor the configured base. For a custom domain, add the appropriate `public/CNAME` and configure DNS in GitHub Pages. The deployed app is available at https://frolovmo.github.io/EyeGym/.

## Assets and future native support

The committed icons and WAV clips require no generation during development or CI. To regenerate on Windows with the Microsoft Zira Desktop and Irina Desktop voices installed:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate-audio.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate-icons.ps1
```

Review regenerated narration against both language resources before release. These are synthetic system voices. Adding a language requires UI resources, narration clips and precache coverage.

Capacitor can package the Vite `dist` directory. Keep the domain engine and replace the storage/audio/browser lifecycle adapters with native implementations as needed. Native notifications and background capabilities require separate platform-specific behavior and permissions; the web app does not promise them.

## Release verification limits

Before public release, verify on a physical iPhone: Add to Home Screen, offline cold launch, silent-mode/audio interruptions, locking/unlocking, safe areas and VoiceOver. Check Russian narration quality with a fluent reviewer. Have massage and wellness copy reviewed by an appropriate professional; the app does not present these exercises as clinically validated therapy. Screen-break and symptom language follows general [NHS eye-care guidance](https://www.nhs.uk/symptoms/dry-eyes/).

## Daily use improvements (1.1)

Palming is an optional individual/program exercise with closed-eye artwork and bundled English/Russian narration. It instructs users to cup clean hands without touching or pressing the eyes or eyelids. Original preset durations stay unchanged.

By default, every spoken introduction and phase cue plays once per session. Repeated phases and exercise entries use soft metronome ticks. Settings can restore repeated narration or disable ticks independently. Guidance memory survives interrupted-session recovery; the app preserves the selected exercise order. Replaying instructions remains available manually.

Keep screen awake is enabled by default during preparation and running. Locks are released on pause, exit and completion; unsupported APIs, permission denial and power-saving restrictions fall back to the phone's normal behavior. Apple documents Home Screen wake-lock support from iOS/iPadOS 18.4: https://webkit.org/blog/16574/webkit-features-in-safari-18-4/.

Calendar badges now show sessions per day. Tap a date for completed exercises, active time and individual sessions.

Settings supports up to 12 daily reminder times for each custom program. In-app reminders fire at matching local times while visible and idle, are deduplicated across reloads, and do not catch up missed times. To get alerts while EyeGym is closed, export the recurring .ics events and import them into a calendar synced to the iPhone. Calendar controls alert delivery. Import on a computer if iPhone does not offer an import action. Editing or deleting the schedule in EyeGym does not modify events already imported into a separate calendar; remove those events before re-importing. No background web notification service or backend was added.

The v1 storage key remains valid. New preferences, schedules, Palming and guidance memory are added without clearing existing settings, programs or history. Backups from the original version are still accepted.

## Program management and orthoptic templates (1.2)

The home-program selector includes all five presets and every custom program. Automatic selection retains the earlier first-custom/Quick Break behavior. You can keep up to 100 custom programs, create another with a fresh draft and suggested name, and delete one directly from Settings. Deletion removes its in-app reminder schedule and resets its selected shortcut, while preserving completed history and other programs.

The new Strabismus / orthoptic plan is an editable template containing smooth convergence, rest, jump convergence and rest. Both new exercises carry a clinician-guided badge in the library, editor, settings and training. Starting them, individually or within any program, requires confirmation that an orthoptist prescribed and demonstrated those exercises and that timings match the prescription. They use real targets, not simulated depth on the phone; there is no on-screen convergence target or imposed phase cadence. The default 30-second entries are timer placeholders, not a therapeutic dose. Neither this template nor the general wellness exercises is presented as a universal strabismus treatment.

Clinical context and patient instructions:

- https://engage.aapos.org/glossary/exotropia
- https://www.plymouthhospitals.nhs.uk/display-pil/pil-eye-exercises-6845
- https://www.gloshospitals.nhs.uk/your-visit/patient-information-leaflets/convergence-exercises/

Existing backups gain the new preset and exercise preferences without losing old programs, even when the old 100-program limit was reached. Offline English/Russian narration is bundled for both new entries. A physical-device review and review of medical copy by a qualified eye-care professional remain release checks beyond automated testing.
