# Foundation Blueprint

The engineering standard for this project, inherited from **Miroji** (`../mirror_app`) —
a React Native app shipped to the App Store, Google Play, and F-Droid. This document is
the blueprint to build against, plus the lessons that were expensive to learn the first
time.

> **Order of work:** UI design first (see `AGENTS.md`), then this foundation, then
> features. Do not scaffold before the design phase.

---

## 1. Architecture — Hexagonal (Ports & Adapters)

Source dependencies point **inward only**. The domain knows nothing about React, Expo, or
any library; libraries live at the very edge.

```text
  UI layer            screens/ · components/ · hooks/
        │ depends on
        ▼
  application/        Providers (dependency injection via React Context)
        │ provides an
        ▼
  core/ports          ◄─ the contract (interfaces)
        │ implemented by        ▲ adapters depend only on the interface
        ▼                       │
  adapters/           the ONLY importers of expo-* / third-party libraries
        │ wraps
        ▼
  third-party         expo-camera, expo-speech-recognition, …

  core/domain — pure types. Imported by every layer; imports nothing.
```

### Directory layout

```text
src/
  core/
    domain/         pure TypeScript types — no imports at all
    ports/          interfaces the adapters must satisfy
  adapters/         one folder per wrapped library
  application/
    providers/      DI wiring via React Context
  components/       presentational, one folder each (+ index.ts barrel)
  screens/
  hooks/            facades composing ports
  i18n/
    translations/   en.ts (default) · pt.ts
  types/
```

### Ports this project will likely need

| Port | Wraps | Why it's behind a port |
| --- | --- | --- |
| `ITorchPort` | camera/torch API | flash output is the riskiest hardware dependency — mock it in tests |
| `ISpeechRecognitionPort` | speech-to-text | swappable, and unavailable in test/CI environments |
| `ITextToSpeechPort` | `expo-speech` (or equivalent) | reads decoded text aloud; output-only, needs **no** permission |
| `ILocalePort` | `expo-localization` | same pattern as Miroji |
| `IPermissionPort` | camera + microphone permission | two permissions here, unlike Miroji's one |

**The Morse encoding itself belongs in `core/domain` as pure functions** — no React, no
Expo, no I/O. That makes it exhaustively unit- and property-testable, and it is the part
where mutation testing will genuinely earn its keep.

### Type-driven domain modeling

Make illegal states unrepresentable. Miroji's example:

```ts
type PermissionState =
  | null                                    // loading / undetermined
  | { granted: true;  canAskAgain: boolean }
  | { granted: false; canAskAgain: boolean };
```

And i18n completeness enforced by the compiler, not discipline:

```ts
type TranslationKey = 'some.key' | 'another.key';
type TranslationMap = Record<TranslationKey, string>;   // missing key = build failure
```

Apply the same to Morse: a `MorseSymbol` union (`'.' | '-'`) beats a bare `string`.

---

## 2. Testing — four tiers, all of them

| Tier | Tool | Proves |
| --- | --- | --- |
| Unit / integration | Jest + React Native Testing Library | each unit behaves |
| Property-based | fast-check | invariants hold for **any** generated input |
| Mutation | Stryker | the tests actually **catch** injected bugs |
| End-to-end | Maestro | the real app works on iOS + Android |

**Thresholds** (from Miroji, carried over):

- Jest coverage: 80% branches/functions/lines/statements
- Stryker: `high: 80`, `low: 60`, **`break: 60`**

**Property-based testing fits Morse unusually well.** Round-trip is a natural invariant:
`decode(encode(text)) === text.toUpperCase()` for any supported input. Write that early.

**E2E selector convention:** `accessibilityLabel` doubles as the Maestro selector (e.g.
`"morse-output"`). Assert on stable labels, **never on localised text** — this app is
bilingual, so text-based selectors will break. Miroji documents this as a conscious
trade-off between screen-reader purity and locale-independent test matching.

---

## 3. Tooling

| Concern | Choice |
| --- | --- |
| Package manager | **pnpm** — CI, EAS, and every script assume it |
| Language | TypeScript, strict + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` |
| Lint | ESLint v9 flat config (`eslint.config.js`) |
| Format | Prettier |
| Pre-commit | Husky → lint-staged (lint + format), plus tests |
| Static analysis | SonarCloud (`sonar-project.properties`) |
| Component workshop | Storybook — **web only** (`.storybook/`) as of 6 Oct 2026. ⚠️ The on-device half (`.rnstorybook/`) is **not** set up here: it needs a generated requires file, Metro wiring and `react-native-gesture-handler`, which this app does not use |
| Visual regression | Chromatic, snapshotting the **web** Storybook. ⚠️ **Dispatch-only** — see §4 |
| Build / release | EAS (`eas.json`) |
| Distribution (test) | Firebase App Distribution |

**SonarCloud gotcha:** turn **Automatic Analysis OFF** in the SonarCloud UI — it conflicts
with CI-based analysis. Mirror Jest's `collectCoverageFrom` negations into
`sonar.coverage.exclusions` so the metric reflects real runtime code.

---

## 4. CI/CD — GitHub Actions

Originally replicated from `../mirror_app/.github/workflows/`. ⚠️ **The triggers
below are what this repository actually runs as of 6 October 2026, and three of
them deliberately diverge from Miroji's blueprint.** Do not copy the old shape
back in.

| Workflow | Trigger | Does |
| --- | --- | --- |
| `ci.yml` | PR + push | lint, typecheck, tests, mutation (PRs only), SonarCloud |
| `e2e.yml` | PR + push, skipped when only store assets, docs, notes, Markdown or tests change | Maestro on iOS (macOS runner) + Android (Ubuntu + emulator) |
| `chromatic.yml` | ⚠️ **`workflow_dispatch` only** | builds web Storybook, publishes to Chromatic |
| `eas-build.yml` | ⚠️ **`workflow_dispatch` only** | EAS production build; **store submit is manual-only** |
| `firebase-distribution.yml` | ⚠️ **`workflow_dispatch` only** | version-gated APK/IPA distribution |
| `release.yml` | push of a `v*.*.*` tag | publishes a GitHub Release from the annotated tag's message. **No build artifacts** |
| `android-mirror.yml` | published release (plain `vX.Y.Z` only) + `workflow_dispatch` | pushes the F-Droid variant's plain-Gradle snapshot to `morse_app-android`. Free; builds nothing. See `notes/FDROID.md` |

⚠️ **Why the three are dispatch-only.** Both services bill against a monthly
allowance, and automatic triggers exhausted it without anyone asking. `eas-build.yml`
once cost *seven iOS builds in one evening* out of fifteen a month;
`firebase-distribution.yml` burned `versionCode 16` and `buildNumber 19` on a
version bump, EAS having incremented both **before** refusing for lack of
credits. Miroji's Chromatic showed 200 runs of which **91 were pushes and 109
pull requests — not one a human decision**.

⚠️ **What that costs, accepted deliberately:** a pull request gets no automatic
visual check, so a regression can reach `main` before anyone dispatches
Chromatic; and testers get no build when the version bumps.

⚠️ `ci-workflows.test.ts` enforces this. It derives the list from workflows that
reach a cloud `eas build` **or** publish to Chromatic, and asserts
`workflow_dispatch` is their *only* trigger.

**Rules learned the hard way:**

- **Always set an explicit `permissions:` block** on every workflow (least privilege).
- ~~**Path-filter `eas-build.yml`** so docs/CI-only changes don't burn build quota.~~
  ⚠️ **Superseded 1 October 2026.** Path filters were not enough — a tag, a
  merge, or a version bump still fired it. It is `workflow_dispatch` only now.
- **Gate Firebase distribution on an actual `package.json` version bump**, not on every
  push — otherwise you get duplicate same-version releases.
- **Skip secret-requiring jobs for Dependabot** (`if: github.actor != 'dependabot[bot]'`)
  — fork/bot PRs cannot read secrets.
- **Store submission must be opt-in `workflow_dispatch`**, never automatic on merge.

---

## 5. Git conventions

**Git Flow, strictly:**

- `main` — production-ready, protected. Updated **only** via PR from `develop`.
- `develop` — integration branch. Updated **only** via PRs from feature branches.
- `feature/*` branched from `develop`; `release/*`; `hotfix/*` from `main`.
- **Never commit directly to `develop` or `main`.**

**Other standing rules:**

- Author email must be **`contact@rogeriodocarmo.com`** — never a work address. The
  `includeIf "gitdir:~/Documents/Github/Estudos/"` entry in `~/.gitconfig` handles this
  automatically for repos under this path. **Verify before the first commit anyway.**
- **Never `git rebase`** unless explicitly asked — use merge or recreate.
- Conventional commit messages (`feat:`, `fix:`, `chore:`, `docs:`, `ci:`).
- **Ask before** tagging/releasing, and before adding a version-bump commit to a PR.
- Every GitHub release's notes end with a
  `**Full Changelog**: <prev>...<new>` compare line.
- Maintain a **`COMMANDS.md`** quick-reference at the repo root.

---

## 6. Permissions & manifest hygiene

**This project prompts for two permissions** — `CAMERA` (torch) and microphone (speech) —
and needs four more that no user is ever asked about: `VIBRATE` for the Vibrate output
channel, `INTERNET` and `ACCESS_NETWORK_STATE` for Crashlytics, and
`MODIFY_AUDIO_SETTINGS` for audio focus. All six are declared in `app.json`. What carries
over from Miroji is the discipline of shipping **only** what's genuinely used; what does
not is the idea that the quiet four can be left implicit.

### The manifest-cleaning strategy (carry this over)

Miroji uses an Expo config plugin — `plugins/withCleanAndroidPermissions.js` — that writes
a **release-only** source set (`android/app/src/release/AndroidManifest.xml`) using the
manifest merger's `tools:node="remove"`. Debug builds are untouched, so dev tooling keeps
working; release builds ship a minimal permission surface.

Frameworks inject permissions you never asked for. Miroji's release build had to strip
**seven** of them:

| Permission | Injected by |
| --- | --- |
| `INTERNET`, `ACCESS_NETWORK_STATE` | React Native core (for the Metro dev server) |
| `VIBRATE` | Expo prebuild defaults (inherited from Expo Go) |
| `RECORD_AUDIO` | expo-camera |
| `SYSTEM_ALERT_WINDOW`, `DUMP` | RN dev tooling |
| `READ/WRITE_EXTERNAL_STORAGE` | expo-file-system |

⚠️ **`RECORD_AUDIO` is genuinely needed here** (speech input), unlike in Miroji where it
was stripped. Audit deliberately rather than copying Miroji's removal list verbatim — and
re-audit whenever a feature lands, not only when a dependency does.

Copying that list over cost two bugs, both found in one logcat the first time the Android
E2E job reached the flows:

- **`VIBRATE`** — `Vibration.cancel()` runs whenever playback returns to rest, and without
  the permission Android throws `SecurityException` from native code that no JS
  `try`/`catch` can reach. The app died on launch in every flow.
- **`ACCESS_NETWORK_STATE`** — Crashlytics' transport calls
  `ConnectivityManager.getActiveNetworkInfo()` before every upload. Without it: *"Crashlytics
  report could not be enqueued to DataTransport"*. Caught, so nothing crashed — Android
  release builds simply never sent a crash report.

Debug builds keep both, so neither showed up outside a release build.

**The lesson is structural, not a longer comment.** What the app keeps now lives in
`app.json`, not in the plugin's prose, and `plugins/withCleanAndroidPermissions.test.ts`
fails if the two lists ever name the same permission. A comment cannot fail a build; that
is precisely how `VIBRATE` came to sit on both sides at once.

### Verification is mandatory

**Always verify the permission surface on the BUILT artifact**, never from the manifest
source, and **never via `strings`**:

```bash
aapt2 dump permissions app-release.apk        # APK
bundletool dump manifest --bundle=app.aab     # AAB (protobuf — aapt2 cannot read it)
unzip -p app.ipa "Payload/*.app/Info.plist" | plutil -p -   # iOS
```

`DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` will appear — that's androidx declaring a
signature-level permission for its own broadcast receivers. It is not user-facing, not
grantable to other apps, and **must not be stripped** (doing so weakens security).

---

## 7. Dependency management

- Transitive vulnerabilities are patched via **`pnpm.overrides`**.
- ⚠️ **Override values must be caret ranges (`^1.2.3`), never open-ended `>=`.** An
  override value is a *range*, and the resolver picks the **highest** matching version —
  so `">=1.1.17"` can resolve to `5.0.9` and silently force an incompatible major onto a
  consumer. Overrides *replace* the consumer's own constraint, so there is no safety net.
- When one advisory spans several majors, add a **separately scoped override per chain**
  (`"minimatch@3>brace-expansion": "^1.1.17"`).
- ⚠️ **Verify resolutions in the lockfile, per consumer** — `pnpm why` aggregates and can
  hide which consumer got which version.
- **Peer-only dependencies cannot be fixed with `overrides`** (there's no graph edge to
  rewrite) — declare them explicitly in `devDependencies` instead.
- **Never merge two lockfile-touching PRs in parallel.** Git merges `pnpm-lock.yaml` as
  text and can produce *valid-looking but broken* YAML with duplicate keys. Merge one,
  refresh the other.
- Configure Dependabot to target `develop`, and **ignore Expo-SDK-curated packages**
  (`expo`, `expo-*`, `react`, `react-native`, `react-native-*`, `jest-expo`, …) — those
  must move together via `expo install` when bumping the SDK.
- ⚠️ **The curated set is `expo/bundledNativeModules.json` in the installed SDK, not the
  naming convention.** `@react-native-async-storage/async-storage` is curated, is pinned
  to an exact version, and matches none of those prefixes — so it slipped the ignore list
  and Dependabot proposed a native-module major for it. Diff the ignore list against that
  file when bumping the SDK.

---

## 8. Store readiness

- **Privacy policy** hosted on GitHub Pages (`docs/`), linked from both store listings.
  Required for camera *and* microphone permissions.
- **GitHub Pages needs a `docs/index.html`** or the root URL 404s. ⚠️ This was written
  here and then left undone: `morse_app` ran a 404 at its own root until
  14 October 2026, while the app was already public on the App Store.
- ⚠️ **`docs/` IS THE PUBLIC SITE, NOT A DOCS FOLDER.** Everything in it is served to
  anyone. Engineering notes belong in `notes/` — ten of them were being published as
  raw markdown, tester counts and store strategy included, because the folder's NAME
  suggests otherwise. `docs-site.test.ts` fails the build on a `.md` file or a
  subdirectory there, because a comment would not have survived.
- Google Play **short description forbids promotional words** — "no ads" / "sem anúncios"
  is rejected. Keep promo language out of that field.
- Google Play requires a **closed test: 12+ testers, continuously opted in for 14 days**,
  for personal accounts. 🔑 The counter measures **per-person unbroken opt-in tenure** —
  one tester leaving resets the qualifying cohort. Recruit well above 12 for margin, and
  never touch tester configuration mid-window. Google evaluates at **review** time, not
  submission time.
- If targeting **F-Droid**: everything must build from source with no proprietary
  dependencies. Expect real work — see `../mirror_app/docs/FDROID.md`.
- OEM stores (Samsung, Xiaomi) require **company registration** and are not viable for an
  individual developer. Huawei accepts individuals but requires a bank-card scan.

---

## 9. Product requirements

### Core features

1. **Typed text → Morse** — visual dots/dashes rendered on screen
2. **Speech → Morse** — device speech-to-text, then encode
3. **Flash output** — play the Morse pattern on the device torch
4. **Morse → text** — via **tap input** (press duration = dot/dash), with a
   **user-configurable** dot/dash threshold; plus typed-Morse decoding
5. **Text-to-speech** — the decoded text is read aloud (output-only, no permission)
6. **Informational pages** — what Morse code is, its history and structure
7. **Learning tips** — how to memorise and practise Morse

### Localisation

**English (default), Brazilian Portuguese and Spanish** (decided 2026-08-21). This
covers the **entire UI**, not only input — every user-facing string is translated, and
typed *and* spoken input are supported in all three. First-class requirement, not an
afterthought:

- Speech recognition must be configured per-locale, and the recognition locale is
  **separate from the interface locale** — it follows the interface by default but can
  be overridden (a device may not have every recogniser installed)
- The i18n `TranslationMap` type makes missing keys a build error. With three locales
  this matters more, not less: a missing `es` key must fail the build, never fall back
  silently to English
- E2E tests must not assert on localised strings
- **Layouts must survive the longest locale.** pt-BR and es strings run noticeably
  longer than English; the design phase already caught one row that fit in English at
  390pt and collided at 360pt in Portuguese. Check narrow widths in the longest locale,
  not just the default one

### Accented letters (decided 2026-08-21)

**Support the three ITU-coded letters these locales actually need; strip every other
diacritic to its base letter.**

| Input | Sent as | Why |
| --- | --- | --- |
| `Ç` | `-.-..` | ITU-coded, and Portuguese needs it |
| `É` | `..-..` | ITU-coded, common in both pt and es |
| `Ñ` | `--.--` | ITU-coded, and `año` ≠ `ano` |
| `Ã Õ Â Ê Ô Á Í Ó Ú Ü À` … | base letter | ITU defines no distinct code |

Stripping `Ñ` would be wrong — it is a distinct letter in Spanish, not an accent — and
`Ç` likewise in Portuguese. The rest have no standard code, so inventing one would make
the output unreadable to any other Morse operator.

This makes the round-trip invariant **conditional**, and the test must say so:

```ts
decode(encode(text)) === normaliseForMorse(text).toUpperCase();
```

where `normaliseForMorse` keeps `Ç É Ñ` and folds all other diacritics
(NFD, drop combining marks). Do **not** write the test as
`decode(encode(text)) === text.toUpperCase()` — it passes only for ASCII input and
silently misrepresents what the encoder does. `normaliseForMorse` is itself a pure
`core/domain` function and deserves its own property tests.

### Decoding: Morse → text (decided 2026-08-21)

Both directions are in scope. Decoding is harder than encoding because **Morse is not
self-delimiting** — `...---...` with spacing stripped could read as `SOS` or `EEETTTEEE`.
The gaps carry as much information as the symbols:

| Gap | Length | Means |
| --- | --- | --- |
| Intra-character | 1 unit | next symbol, same letter |
| Inter-character | 3 units | letter boundary |
| Word | 7 units | space |

**Input method: tap input.** A single button; press *duration* distinguishes dot from dash,
and the *gaps between* presses reconstruct letter and word boundaries.

⚠️ **The dot/dash threshold must be user-configurable.** "Long" is relative to the
operator's speed, so a hardcoded millisecond cutoff will fit nobody. Expose it as a
setting (and consider deriving a sensible default from a short calibration, or adapting
from a rolling window of recent presses). Treat the threshold as **domain state**, not UI
state — it belongs in `core/`, injected into the decoder, so it is testable without a UI.

This doubles as a **practice feature**, which pairs naturally with the learning-tips pages.

**Typed-Morse decoding is nearly free** and worth having too: split on whitespace,
reverse-lookup each group. Same purity as the encoder — a `core/domain` function with no
I/O, and it makes the round-trip invariant real:
`decode(encode(text)) === text.toUpperCase()`.

**Explicitly out of scope:** audio (microphone FFT) and light (camera) detection of Morse
signals. Real signal processing, fragile in the real world, and it would push toward
native modules that undermine the hexagonal boundaries.

### Text-to-speech output (decided 2026-08-21)

Decoded text is **read aloud** by the app. Note this is the *opposite* direction from the
speech-to-text input feature and must not be confused with it:

| | Direction | Permission |
| --- | --- | --- |
| Speech recognition (input) | voice → text → Morse | **microphone required** |
| Text-to-speech (output) | Morse → text → voice | **none** |

TTS is output-only, so it adds **no** permission. It must respect the EN/pt-BR locale
setting — read Portuguese text with a Portuguese voice.

### Open design questions (resolve during the design phase)

- App name / brand (the repo is deliberately named generically)
- Audio output (beeps) for the *encode* direction, alongside visual and flash?
- Adjustable playback speed (WPM) for flash/audio output?
- Offline-only, or any network features? *(Offline-only keeps the permission and privacy
  story clean — worth defending.)*
