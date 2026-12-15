# Distribution feature switches

Edit `config/features.json` on the intended branch, then restart development or rebuild. These are build-time developer switches, not user settings or remotely controlled features. Every exercise and built-in program must have an explicit boolean; unknown or missing flags fail configuration validation.

| Branch | Distribution | Exercises | Built-in programs |
| --- | --- | --- | --- |
| `main` | `web` | All 14 enabled | All 5 enabled |
| `main_google` | `google` | Original 8 enabled | Quick, Daily, Relief, Extended |
| `main_apple` | `apple` | Original 8 enabled | Quick, Daily, Relief, Extended |

Both store candidates initially disable `convergence`, `jumpConvergence`, `temple`, `forehead`, `jaw`, and `palming`, plus the `strabismus` preset. This is a conservative product scope decision, not a claim that each excluded exercise violates store rules. The distributions can diverge later by editing their own properties file.

Disabled exercises disappear from the library, preferences and editor. Their instructional translations and narration files are excluded from production assets and the offline cache. Session execution also checks availability. Shared cues remain when another enabled exercise needs them. Development blocks requests for disabled narration too.

A program containing any disabled exercise is unavailable as a whole, including if that entry was unchecked. Saved custom programs, preferences, history and paused sessions are preserved for backup and use in a compatible edition. The app explains unavailable saved content and prevents starting or resuming it; it does not silently shorten a saved workout. Disabling a built-in program also prevents its saved session from resuming. General catalog identifiers remain for backup compatibility.

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run check:features`, `npm run test:e2e`, and `npm run test:subpath` with Node 22.13 or newer. The asset check verifies excluded English instructions and exercise audio are absent and the offline cache matches the flags. Browser tests verify both mobile engines and incompatible saved data. `dist/feature-manifest.json` records the built configuration.

CI checks all three branches and uploads their web build artifacts. Only `main` deploys GitHub Pages. The store branches are web candidates: no native Android/iOS package or store submission is created by these switches. Account eligibility, final content, privacy, native behavior and store approval still require the work described in [STORE_READINESS.md](STORE_READINESS.md).

When bringing updates from `main` into either store branch, review and retain that branch's `config/features.json`, then rerun checks. Never resolve a configuration conflict by automatically accepting the web configuration.
