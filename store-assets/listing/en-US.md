# Store listing — en-US

English (default). Paste-ready: every fenced block below is exactly what goes in the
matching store field, and nothing else in this file is.

| Block | Google Play | App Store Connect |
| --- | --- | --- |
| App name | App name — 30 | Name — 30 |
| Short description | Short description — 80 | — |
| Subtitle | — | Subtitle — 30 |
| Keywords | — | Keywords — 100 |
| Promotional text | — | Promotional Text — 170 |
| Full description | Full description — 4000 | Description — 4000 |
| Release notes | What's new — 500 | What's New in This Version — 4000 |

Three blocks serve both stores, and that is deliberate: copy kept twice is copy
that disagrees with itself eventually. Where the two limits differ, Play's is
the tighter one and fits inside Apple's either way — so the shorter limit is the
one that governs.

The file is named for Play's locale code. App Store Connect calls this same
language **English (U.S.)**.

`store-listing.test.ts` fails the build if a block outgrows its field — copy
that is too long is rejected at paste time, one field at a time, in a browser.

See [PLAY-CONSOLE.md](../../notes/PLAY-CONSOLE.md) and [APP-STORE.md](../../notes/APP-STORE.md)
for the answers that are not per language.

## App name

```text
OmniMorse
```

## Short description

```text
Encode. Decode. Learn. Morse by sound, light, screen or vibration.
```

## Subtitle

The punchline, verbatim. It fits in 22 of Apple’s 30 characters, which is
the only language where it does.

```text
Encode. Decode. Learn.
```

## Keywords

App Store only. Comma-separated with no spaces — a space after a comma is a
character Apple counts and nothing gains by it. Apple pairs keywords into
phrases by itself, so morse and code already cover the search "morse code".

Under the limit on purpose. Filling the last characters with weaker terms is
the same mistake as a fourth Play tag: an install that bounces is the worst
signal a new app can send.

```text
morse,code,translator,cw,telegraph,sos,signal,beacon,dots,dashes,ham,radio,decoder,alphabet
```

## Promotional text

App Store only, and the one field that can be changed WITHOUT shipping a build
or waiting for review. It sits above the description. Use it for whatever is
worth saying this month; the description is what stays.

```text
Four ways to send a message: sound, the camera flash, the screen, or vibration. Switch any of them on or off while it plays. Tap a letter to hear just that one.
```

## Full description

```text
OmniMorse turns text into Morse code and Morse code back into text.

Type a message and watch it become dots and dashes letter by letter. Say it out loud and let the phone transcribe it. Or tap it in yourself on a key that measures how long you hold it — press briefly for a dot, hold for a dash — with a cut-off you can set to match your own speed.

FOUR WAYS TO SEND IT

A message can go out as sound, as the camera flash, as a flashing screen, or as vibration. Switch any of them on or off, even while a message is playing. They run together, in step, from one clock.

LEARN IT PROPERLY

Tap any letter to hear just that one — the quickest way to learn the rhythm. The Learn tab has the full alphabet, the timing rules that make the silences matter as much as the marks, and five things that actually work for memorising it.

IN YOUR LANGUAGE

The whole interface is in English, Brazilian Portuguese and Spanish. So is speech input, where your device supports it.

PRIVATE BY DEFAULT

No account. No advertising. No analytics. Nothing you type, say or key ever leaves your phone. The app sends anonymous crash diagnostics so failures can be fixed, and you can switch that off in Settings.
```

## Release notes

For 0.3.13. Replace for each release; keep the shape.

0.3.13 adds Share on the Translator: the message goes to the system share
sheet as OmniMorse.wav, the same tones at the same speed as Emit. It adds the
expo-sharing native module, so it needs a new binary on both platforms; an
over-the-air update cannot deliver it. ⚠️ It was not requested by a tester:
do not present it as tester feedback.

Earlier: 0.3.12 declares the portrait screen, the camera and the microphone as optional
Android hardware. Play Console refused the 0.3.11 (19) closed-test release
because expo-camera's code scanner implied a required portrait screen; the
camera and microphone were implied by their permissions. ⚠️ It came from that
refusal, not from a tester: do not present it as tester feedback. iOS is
unchanged, so there is nothing new to submit to App Store Connect for this
version; 0.3.11 (19) went to App Store Connect from Xcode on 22 November.

⚠️ 0.3.6 SHIPPED WITH 0.3.5's NOTES — this block was not replaced, so the
tablet illustration fix went to both stores unannounced. It is the one part of
a release nothing can catch being stale, because a sentence about the wrong
version is still a well-formed sentence of the right length.

⚠️ The build number is assigned by EAS at build time and is not in this
repository — read it off the binary, or off the Settings screen, which shows it
from 0.3.5 onward.

⚠️ AND 0.3.7's FIRST DRAFT OF THIS BLOCK DESCRIBED A BUILD THAT DID NOT
SHIP YET — written before the permission-refusal feedback and the label/dot
work were merged, so it mentioned neither. The stale-notes trap has two
directions: copy left over from the last release, and copy written before
this one finished. Re-read this block against the log on the day you submit.

```text
• Share a message as sound: the new share button, next to copy, sends it as an audio file to any app you choose, at your playback speed.
```

## Release notes (App Store)

Optional. When present, App Store Connect's What's New takes this block and Play
keeps the shared Release notes block above; when absent, both stores take the shared
one. It exists because the two stores can be on different versions: 0.3.13 is
the first iOS release since 0.3.7, so its What's New covers 0.3.9 to 0.3.13,
while Play users already had 0.3.12. It leaves out what does not apply to
iOS: the 0.3.11 speech change and the 0.3.12 install change are Android-only,
and the 0.3.9 privacy-policy section is the F-Droid build's. Delete the block
once the stores are back in step.

```text
• Share a message as sound: the new share button, next to copy, sends it as an audio file to any app you choose, at your playback speed.
• Settings can now measure your dot / dash cut-off: tap "Calibrate by tapping", key three dots and three dashes, and it matches your own speed.
• The Tap screen can copy what you keyed, or send it to the Translate screen to play it back as sound, light or vibration.
• The Tap screen now shows how fast you keyed, in words per minute. It counts your dots, dashes and the silences inside each letter, so pausing between letters or words does not slow it down.
```
