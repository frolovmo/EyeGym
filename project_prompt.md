# EyeGym — Free Eye Exercise PWA

## 1. Project objective

Build a production-ready, mobile-first Progressive Web Application (PWA) for daily eye exercises, relaxation, and digital eye strain reduction.

The application must be completely free:

- No advertisements.
- No subscriptions.
- No registration or authentication.
- No analytics or tracking.
- No backend.
- Full offline functionality after the initial successful installation and caching.

The primary target platform is iPhone (Safari and installed PWA), but the application must also work on Android and desktop browsers.

The application should be architected to support future integration with Capacitor for native iOS and Android distribution.

## 2. Technology stack

- React
- TypeScript with strict mode
- Vite
- Tailwind CSS
- SVG and requestAnimationFrame for exercise animations
- Vite PWA Plugin
- LocalStorage for preferences and workout history
- Web Audio API for optional sound feedback
- i18next for localization
- Vitest for unit testing
- Playwright for end-to-end testing
- GitHub Pages for deployment

Use current stable, mutually compatible dependency versions. Avoid unnecessary dependencies and overengineering.

## 3. Exercise engine

Implement a reusable, configuration-driven exercise engine.

Each exercise should define:

- Unique identifier
- Localized name
- Localized description
- Instructions
- Default duration and supported minimum/maximum duration
- User-configurable duration in seconds
- Enabled/disabled preference
- Localized voice guidance and timed spoken cues
- Animation type
- Animation speed
- Supported configuration parameters
- Optional preparation countdown

Implement the following exercises:

| Exercise | Default duration | Description |
|---|---:|---|
| Blinking | 30 sec | Animated prompts for gentle blinking |
| Horizontal movement | 30 sec | Slowly moving point from left to right |
| Vertical movement | 30 sec | Slowly moving point from top to bottom |
| Diagonal movement | 30 sec | Alternating diagonal trajectories |
| Circular movement | 30 sec | Clockwise and counterclockwise movement |
| Figure eight | 30 sec | Horizontal infinity-shaped trajectory |
| Near-far focus | 60 sec | Alternate between a nearby object and a real distant object |
| Eye relaxation | 60 sec | Close eyes and relax |
| Temple massage | 30 sec | Guided gentle massage of the temples, away from the eyes |
| Forehead massage | 30 sec | Guided gentle massage of the forehead above the eyebrows |
| Jaw relaxation massage | 30 sec | Guided gentle massage of the jaw muscles |

Per-exercise configuration requirements:

- Allow users to adjust the duration of every exercise before starting an individual exercise or program.
- Use an accessible seconds input with convenient presets; validate finite positive whole seconds against each exercise's documented limits.
- Allow each exercise to be enabled or disabled globally in the exercise library and settings, and individually within each program.
- Global disable takes precedence over program inclusion. Disabled exercises remain visible for configuration but are excluded from session playback.
- Persist global preferences and per-program overrides locally. Resolve duration in this order: program override, user exercise preference, exercise default.
- Recalculate program duration and exercise count immediately when duration or inclusion changes. Display configured totals instead of fixed nominal program lengths.
- Prevent starting a program with no enabled exercises and explain how to enable one.
- Snapshot the resolved exercise sequence and settings at session start; subsequent configuration changes apply to the next session.
- Support restoring defaults.

Massage exercises must use illustrated instructions and spoken cues rather than a moving eye-tracking target. Keep them optional and disabled by default; users can enable them for individual sessions or add them to programs.

Animation requirements:

- Smooth and continuous movement.
- Adjustable speed.
- Adjustable target size.
- High-contrast target.
- No sudden movements or flashing.
- Responsive trajectories based on available viewport dimensions.
- Keep the target within safe screen boundaries.
- Support clockwise and counterclockwise trajectories where appropriate.
- Correctly pause and resume animations.
- Respect reduced-motion accessibility preferences.

Do not simulate distant focus using an object rendered on the phone screen. Provide instructions to look at a real distant object instead.

### Voice guidance

Provide optional spoken instructions for every exercise, including massage exercises, in English and Russian. Here, voice guidance means the app speaks to the user; microphone-based voice control is outside the MVP scope.

- Announce the exercise name, concise instructions, and relevant phase changes, such as near/far focus, movement direction changes, massage steps, and completion.
- Provide audio cues that allow users to follow eyes-closed and look-away exercises without watching the screen.
- Keep guidance optional and show equivalent text for every spoken instruction.
- Bundle localized audio clips with the app and cache them for offline use; do not require cloud speech services or assume device text-to-speech voices work offline.
- Start audio only after an explicit user interaction and handle unavailable or blocked playback gracefully without preventing training.
- Play introductory instructions during preparation, before the timed exercise begins. With preparation countdown disabled, still provide an instruction stage before starting the exercise timer.
- Synchronize phase cues with active exercise time. On pause or interruption, stop playback; on resume, provide the current phase cue without replaying stale queued prompts.
- Cancel pending and playing guidance on skip, restart, exit, completion, and language change. Never allow overlapping narration or duplicate announcements.
- Replaying instructions during a timed exercise pauses training and requires explicit resume.
- Keep audio behind a platform abstraction so Capacitor can provide a native implementation later.

## 4. Training programs

Provide four predefined programs.

### Quick break — 2 minutes

- Blinking: 30 seconds
- Near-far focus: 60 seconds
- Relaxation: 30 seconds

### Daily training — 5 minutes

Include the eight original movement, focus, blinking, and relaxation exercises with their default durations. The three optional massage exercises are available separately and do not change this default five-minute sequence.

### Screen fatigue relief — 5 minutes

- Gentle blinking: 60 seconds
- Looking into the distance: 60 seconds
- Horizontal movement: 30 seconds
- Vertical movement: 30 seconds
- Eye relaxation: 120 seconds

### Extended training — 10 minutes

A configurable extended version of the daily training program with slower movements and longer relaxation periods.

Additionally, allow users to create custom training programs by selecting exercises, changing their order, duration, and animation speed, and enabling or disabling each entry without removing it. Provide the same duration and inclusion controls for predefined programs, with an option to restore the original preset. Listed program lengths describe the unmodified presets.

## 5. Application screens

### Home screen

- Application name and logo.
- Today's training status.
- Current training streak.
- Quick-start button.
- Available training programs.
- Total duration and number of exercises per program.
- Access to custom programs.

### Training screen

- Current exercise name.
- Exercise instructions.
- Voice guidance mute/unmute and replay-instructions controls.
- Large animation area.
- Remaining exercise time.
- Overall session progress.
- Current exercise index.
- Play/pause button.
- Previous/next exercise buttons.
- Restart exercise button.
- Exit training button.
- Optional fullscreen mode.
- Three-second preparation countdown.

Prioritize the exercise animation over decorative UI elements.

### Training completion screen

- Completed program.
- Total training duration.
- Number of completed exercises.
- Updated training streak.
- Return to home button.

### Exercise library

- List of available exercises.
- Exercise descriptions.
- Animation previews.
- Ability to start individual exercises.
- Per-exercise duration controls and enable/disable switches.
- Optional massage exercises with illustrated instructions and voice previews.

### Statistics screen

- Daily training history.
- Weekly and monthly activity.
- Total completed sessions.
- Total training minutes.
- Current and longest streak.
- Training calendar.

### Settings screen

- Language selection.
- Light, dark, and system themes.
- Animation speed.
- Target size and color.
- Sound feedback.
- Voice guidance enable/disable, volume, and preview, independently of sound effects.
- Per-exercise default durations and enable/disable preferences.
- Preparation countdown.
- Automatic exercise transitions.
- Reminder preferences.
- Export/import local training data.
- Reset application data.

### About screen

- Application purpose.
- Privacy statement.
- Health disclaimer.
- Application version.
- No Ads. No Subscriptions. No Tracking.

## 6. UX/UI requirements

Create a polished, minimalist, modern interface inspired by native iOS fitness and wellness applications.

Design principles:

- Mobile-first.
- Calm, minimalistic visual appearance.
- Large typography and clear hierarchy.
- Large touch targets (at least 44 × 44 CSS pixels).
- Rounded cards.
- Subtle transitions.
- No unnecessary visual clutter.
- Comfortable contrast.
- Proper iPhone safe-area support.
- Light and dark themes.
- Responsive portrait and landscape layouts.

Use a calm green/teal accent color.

Implement bottom navigation:

- Home
- Exercises
- Statistics
- Settings

During an active training session, hide unnecessary navigation elements.

Use SVG for application icons and exercise illustrations where appropriate.

## 7. PWA requirements

The application must be installable on iPhone through Safari using Add to Home Screen.

Implement:

- Web app manifest.
- Service worker.
- Offline caching of all essential application assets, including both languages of voice guidance.
- Standalone display mode.
- Application icons in required sizes.
- Maskable icons.
- Apple touch icon.
- Theme and background colors.
- iOS status bar and safe-area support.
- Installation instructions for iPhone and Android.
- Application update detection and a safe update mechanism.

Ensure the application works correctly when launched from the iPhone home screen without an internet connection after initial caching.

Do not rely on browser APIs unsupported by iOS Safari.

Provide graceful fallbacks for unavailable features.

Do not promise scheduled background notifications or reliable background timers in the PWA. Abstract these capabilities so native implementations can be added later through Capacitor.

For the MVP, provide in-app break reminders while the application is active.

## 8. Timer and session management

Implement a reliable training session state machine:

- IDLE
- PREPARING (instruction playback and optional countdown)
- RUNNING
- PAUSED
- COMPLETED
- CANCELLED

Requirements:

- Do not rely solely on setInterval for elapsed time calculations.
- Use monotonic timestamps where appropriate.
- Prevent timer drift.
- Automatically pause training when the application becomes hidden or inactive.
- Require explicit resume when returning to an interrupted session.
- Correctly handle manual exercise skipping and restarting.
- Prevent duplicate completion events.
- Persist completed sessions only once.
- Properly clean up animation frames, timers, and event listeners.

## 9. Localization

Support two languages from the beginning:

- English
- Russian

Automatically detect the device language on first launch.

Allow manual language selection.

Keep all user-facing strings in translation resources. Do not hardcode UI text in components.

## 10. Application architecture

Separate business logic from presentation and platform-specific capabilities.

Suggested project structure:

```text
src/
  app/
  components/
  features/
    exercises/
    training/
    programs/
    statistics/
    settings/
  core/
    exercise-engine/
    session-engine/
    animations/
    models/
  services/
    storage/
    audio/
    reminders/
    platform/
  hooks/
  i18n/
  styles/
  tests/
public/
```

Requirements:

- Configuration-driven exercise definitions.
- Reusable animation components.
- Framework-independent session engine where practical.
- Typed domain models.
- Versioned local storage schema.
- Storage abstraction.
- Platform capability abstraction.
- No direct coupling between domain logic and browser-specific APIs.
- Future compatibility with Capacitor.
- Keep the implementation simple and maintainable.

## 11. Health and safety

Position the application as a wellness tool for relaxation and visual breaks, not as medical treatment.

Do not claim that eye exercises:

- Cure myopia.
- Restore visual acuity.
- Replace glasses or contact lenses.
- Prevent or treat eye diseases.

Include a clear disclaimer.

Encourage users to:

- Perform exercises gently.
- Avoid forcing extreme eye movements.
- Stop if they experience pain, dizziness, double vision, or discomfort.
- Take regular breaks from screens.
- Consult an eye care professional when necessary.

Massage content must describe gentle external relaxation only. Do not include pressure on eyeballs or eyelids, rubbing the eyes, or instructions that imply medical treatment. Show these boundaries in both text and narration before massage begins. Have the exercise instructions reviewed against reputable eye-care guidance before release.

Include an explanation of the 20-20-20 rule.

## 12. Testing

Implement automated tests covering:

- Exercise configuration validation.
- Animation trajectory calculations.
- Training session state transitions.
- Timer accuracy.
- Pause and resume behavior.
- Exercise transitions.
- Background and foreground transitions.
- Session completion and duplicate prevention.
- Statistics calculations.
- Local storage persistence.
- Custom program creation.
- Per-exercise duration validation, preference persistence, and override precedence.
- Global and per-program enable/disable behavior, recalculated totals, and empty-program prevention.
- Session configuration snapshots and exclusion of disabled exercises.
- Localized voice guidance, preparation timing, phase synchronization, mute, replay, and cancellation without overlapping playback.
- Audio failure fallback and offline availability of all voice assets.
- Massage instruction and narration availability in both languages.
- Language switching.
- Theme switching.
- Basic mobile navigation.

Test against mobile viewport sizes and Safari-compatible browser behavior.

## 13. Deployment

Configure GitHub Actions for:

- Dependency installation.
- Linting.
- Type checking.
- Unit tests.
- Production build.
- GitHub Pages deployment.

Support deployment under both a root domain and a GitHub Pages repository subpath.

Provide a comprehensive README containing:

- Project overview.
- Architecture overview.
- Local development instructions.
- Build commands.
- Testing commands.
- Deployment instructions.
- iPhone installation instructions.
- Known PWA limitations.
- Future Capacitor integration approach.

## 14. Implementation instructions

First inspect the existing repository and identify any existing code or configuration.

Before implementation:

1. Create an implementation plan.
2. Define the application architecture.
3. Document key technical decisions.
4. Split implementation into manageable milestones.

Then implement the application incrementally.

Do not stop after creating a plan, static mockup, or project skeleton. Continue until a functional MVP is implemented.

Prioritize:

1. Application foundation and design system.
2. Exercise engine and animations.
3. Training session engine.
4. Predefined programs.
5. Training UI.
6. Offline PWA support.
7. Settings and localization.
8. Statistics and custom programs.
9. Automated tests and deployment configuration.

Run linting, type checking, tests, and production build before declaring implementation complete.

Fix discovered issues rather than merely documenting them.

Do not introduce paid services, external runtime dependencies, or unnecessary infrastructure.

Make reasonable implementation decisions independently and document significant assumptions.

The final result should be a working, installable, polished application rather than a proof of concept.