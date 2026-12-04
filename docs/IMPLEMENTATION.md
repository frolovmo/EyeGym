# Implementation plan and decisions

## Milestones

1. Foundation: strict React/TypeScript, Vite, Tailwind, local design system, EN/RU resources.
2. Domain: exercise catalog, bounded trajectories, configuration resolution, monotonic session state machine, statistics, validated versioned storage.
3. Experience: home, program editor, custom programs, exercise library, training, completion, statistics and settings.
4. Platform: bundled bilingual narration, audio abstraction, lifecycle pause/recovery, in-app reminders, offline service worker and safe updates.
5. Delivery: unit and browser checks, icons, root/subpath deployment, README.

## Decisions

- No remote fonts, services, tracking or runtime requests except same-origin application assets.
- Hash navigation works on GitHub Pages without a server rewrite. Vite's base controls all asset URLs.
- A framework-independent engine accepts a monotonic clock and emits immutable snapshots. Browser lifecycle and audio belong to adapters.
- All eleven exercises have duration preferences (10–600 whole seconds). Global inclusion takes precedence over program inclusion. Resolved settings are frozen at session start.
- The original eight exercises remain enabled by default. Three external massage exercises are opt-in. They are relaxation prompts, not treatment protocols; no eyelid or eyeball massage.
- Extended default: blinking 60s, horizontal/vertical/diagonal/circular/figure-eight 60s each, near-far 120s, relaxation 120s = 600s.
- A session is completed when its sequence ends with at least one fully completed exercise. Skips are not completions. Actual active time (including restarts) is recorded separately from planned time. Cancelled/all-skipped sessions do not contribute to statistics or streaks.
- Active days use the device-local completion date, stored at completion. Sessions spanning midnight belong to their completion day. A current streak may end today or yesterday.
- Preparation includes spoken instructions followed by an optional three-second countdown. Autotransition off pauses in the next exercise's preparation stage.
- Instruction replay pauses training. Every interruption requires explicit resume. Recovery checkpoints are written on transitions and every five active seconds; abrupt termination can lose at most approximately five seconds.
- Bundled WAV narration is generated using installed Windows English/Russian voices. Text remains available when audio is disabled or blocked. No microphone access or speech recognition.
- Reminders count visible, idle app time only and never imply scheduled OS notifications.
- Reduced motion replaces tracking movement with static directional instructions. No wake lock/fullscreen dependency; fullscreen is best effort.
- Data import validates the entire file before replacing data after confirmation. Session IDs must be unique. History is bounded to 10,000 entries; storage failures show a persistent warning while retaining in-memory operation.
- Service-worker updates are offered only outside a session. A session is never interrupted to install an update.

## Release checks

Run lint, TypeScript, unit tests, production build and Playwright Chromium/WebKit mobile tests. Verify root and repository-subpath offline launches. Real-device iPhone installation, audio interruptions, accessibility and clinical review of wellness copy remain release checks that browser automation cannot replace.
