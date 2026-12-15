# Store distribution readiness

Assessment date: 2026-12-15. Current application: EyeGym 1.2.0.

This is a preparation and scope assessment, not a certification of store approval or of eligibility for a particular developer account. Separate configurable web candidates are prepared on `main_google` and `main_apple`; see [FEATURE_FLAGS.md](FEATURE_FLAGS.md). No native wrapper, signed store binary or store submission has been created. The main web distribution retains its complete catalog.

## Decisions that come before a store build

The preferred publisher route is a personal account. The current app includes eye-health guidance, strabismus terminology, clinician-prescribed convergence exercises and an orthoptic program. Removing only the strabismus label would not change its actual functionality or establish account eligibility.

Choose a real product scope for a separate store candidate:

1. **EyeGym wellness edition:** omit the two clinical exercises, orthoptic preset, clinical narration and treatment-plan workflows from the distributed package. Retain general visual breaks and relaxation. This remains health/wellness-related, and personal Google Play account eligibility must be confirmed rather than assumed.
2. **General-purpose break/routine timer:** provide user-defined timed activities, neutral presets, optional sounds, reminders and activity history. Omit built-in eye exercises, health guidance and condition-specific content. This is a different product scope, not a wording change to the existing health app. The actual implementation, listing and declarations must all reflect that scope.
3. **App Store first:** assess a wellness edition for individual/sole-proprietor enrollment, while leaving Google Play account eligibility unresolved.

Do not silently remove features from the deployed PWA. A separate candidate must have an explicit build boundary, with tests proving excluded content and audio are not packaged. Do not delete users' original web programs or history when constructing a reduced catalog; export/restore and unsupported-program handling need deliberate migration behavior.

## Account rules are different from application review

| Topic | Google Play | Apple App Store |
| --- | --- | --- |
| Individual publisher | Personal accounts exist, but the account-type policy lists health apps among services requiring an organization account. The broad health definition includes wellness/fitness. Do not promise a personal route for an EyeGym wellness edition. | Enrollment explicitly permits individuals and sole proprietors/single-person businesses. The legal personal name is displayed as seller. |
| Organization/entity issue | Organization verification normally requires a D-U-N-S number, consistent legal business details and verification documents. Acceptance of a particular Georgian IE registration has not been confirmed. | Apps providing services in highly regulated fields, including healthcare, or requiring sensitive user information should be submitted by the legal entity providing those services. Individual enrollment does not guarantee acceptance of clinical functionality. |
| Membership fee | USD 25 one-time registration fee. | USD 99 per membership year, with local pricing where available. |
| Medical content | Health declaration, applicable health-content requirements and accurate claims are required. A disclaimer is not a classification exemption. | Guideline 1.4.1 subjects diagnosis/treatment-related apps to greater scrutiny; relevant claims need support. |
| App quality | Meet current functionality, technical and policy requirements. | Guideline 4.2 requires adequate utility beyond simply repackaging a website. Guideline 4.3(b) also lists simple timers among established categories requiring a meaningfully different or improved experience. Adding a native wrapper alone does not establish compliance. |

For an eligible new personal Play account, the published closed-testing minimum is 12 opted-in testers continuously for 14 days, followed by an application for production access. This testing rule does not resolve the account-type question.

### Question to send Google before paying for an account

> I am a registered Individual Entrepreneur in Georgia and intend to publish under a personal developer account. The proposed app offers [complete feature list]. It has no diagnosis, treatment plans or condition-specific exercises [only if actually removed], no accounts, ads or analytics, and keeps activity history on-device. Does this actual feature set require an organization developer account under your health-app rules? Which health declarations apply?

Send the actual candidate feature list, screenshots and intended store description. Do not declare "no health features" if health/wellness features remain. No support request has been sent on the user's behalf.

## Current repository audit

| Area | Current state | Work before store submission |
| --- | --- | --- |
| Native packaging | React/Vite PWA only; no Capacitor dependencies or generated Android/iOS projects. | Choose scope and stable application IDs, then add a native runtime and signed release builds. |
| Clinical content | Both languages include smooth/jump convergence, an orthoptic preset and a prescribed-plan confirmation. | Remove the actual functions and distributed resources from a non-clinical candidate, or retain them only with a suitable publisher and review route. |
| General claims | Copy describes eye exercises, relaxation and visual breaks. | Review the whole candidate's behavior, text, screenshots, metadata and claimed benefits. General wellness can still fall within Google's health definition. |
| Privacy | No app analytics, account registration, ad SDK or application backend. Preferences/history are in localStorage, with import/export/reset. | Publish an identified publisher's public privacy policy, link it in-app, and complete store privacy/Data Safety forms based on the actual final binary and SDK audit. Consider hosting request metadata and user-directed file exports; avoid an absolute "no data ever leaves the device" claim. |
| Contact information | No store publisher/support identity has been supplied. | Obtain the publisher's chosen public support contact and required business/trader disclosures; do not reuse a Git email address without authorization. |
| Offline assets | Existing PWA precaches its assets and bilingual narration. | Bundle native assets for first-launch offline operation. Disable web service-worker/install/update UI inside the native package. |
| Reminders | Visible-app schedules plus Calendar export. | Implement native local-notification permission and scheduling, edits/cancellation and platform power-management behavior. Do not promise exact delivery regardless of OS restrictions. |
| Storage | Versioned browser localStorage and JSON backup. | Select durable native storage and implement app-upgrade/import migration, including programs incompatible with a reduced catalog. Native installation is a separate storage container from the PWA. |
| Session behavior | Monotonic timers, lifecycle pause, explicit resume and completion deduplication are tested on the web. | Verify Android/iOS lifecycle events, process termination, notification taps, audio interruption and screen-awake behavior on real devices. |
| Accessibility | Existing touch controls, labels and reduced-motion behavior. | Verify TalkBack/VoiceOver, dynamic text sizes, focus order, contrast, safe areas and Android back behavior on-device. |
| Assets/licenses | Repository includes icons, third-party libraries and synthesized narration generated with Windows voices. | Audit dependency licenses and distribution rights for all assets, including generated narration; do not assume store redistribution rights without checking the applicable terms. |
| Listing | No Play/App Store listing has been prepared. | Final name, description, screenshots, age/content ratings, privacy/support URLs, countries and review notes must describe the actual submitted build. |
| Signing/release | GitHub Pages deployment only. | Configure application identifiers, version codes/build numbers, signing ownership and secure key handling; keep signing keys out of Git. |

The local environment is Windows. Java is on PATH, but `adb` was not found there during this assessment. No Android SDK/Android Studio setup or native build has been verified. iOS release preparation requires access to the supported Apple build toolchain on macOS, locally or through a suitable build service.

## Implementation milestones after scope selection

1. Record the chosen scope and account-eligibility evidence. Keep the current PWA unchanged.
2. Create a separate candidate flavor/catalog with truthful copy and explicit data migration. Test both included and excluded features/resources.
3. Add Capacitor/native project configuration. Bundle local content; replace browser-specific update/install, storage, lifecycle and reminder adapters where required.
4. Publish approved privacy/support material and draft accurate listing, Data Safety/App Privacy and applicable health declarations.
5. Produce signed internal-test builds. Run automated checks and physical-device tests, including offline cold launch and notification permission denial.
6. Complete the applicable testing/review process. Resolve reviewer feedback. Publish only the final reviewed candidate through the selected account.

Acceptance requires passing build/device checks and complete store metadata; final store/account approval remains the store's decision.

## Primary references

- Google account types: https://support.google.com/googleplay/android-developer/answer/13634885
- Google health-app categories: https://support.google.com/googleplay/android-developer/answer/13996367
- Google Health apps declaration: https://support.google.com/googleplay/android-developer/answer/14738291
- Google registration: https://support.google.com/googleplay/android-developer/answer/6112435
- Google personal-account testing: https://support.google.com/googleplay/android-developer/answer/14151465
- Apple individual/organization enrollment: https://developer.apple.com/programs/enroll/
- Apple membership and pricing: https://developer.apple.com/help/account/membership/program-enrollment/
- Apple review guidelines, especially 1.4.1, 4.2, 5.1.1(i) and 5.1.1(ix): https://developer.apple.com/app-store/review/guidelines/
- Capacitor Android: https://capacitorjs.com/docs/android
- Capacitor iOS: https://capacitorjs.com/docs/ios
- Capacitor local notifications: https://capacitorjs.com/docs/apis/local-notifications
