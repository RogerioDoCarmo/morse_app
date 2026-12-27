# OmniMorse — YouTube channel description

Two versions. Pick one as the channel description; the other can go on a
localised channel later if you add one.

✅ **All three store links are in, since Google Play went public in December 2026.**
Before that the lines were commented placeholders, because a link nobody can
install from is worse than no link (the rule `notes/PLAY-CONSOLE.md` gives for the
README badges). ⚠️ The channel on YouTube may still carry the old text: paste the
block again when you next edit the channel.

---

## English

```text
OmniMorse turns text into Morse code and Morse code back into text.

Type a message and watch it become dots and dashes, letter by letter. Say it
out loud and let the phone transcribe it. Or tap it in yourself on a key that
measures how long you hold it — briefly for a dot, longer for a dash — with a
cut-off you can set to match your own speed.

FOUR WAYS TO SEND IT
A message can go out as sound, as the camera flash, as a flashing screen, or as
vibration. Switch any of them on or off, even while a message is playing. They
run together, in step, from one clock.

LEARN IT PROPERLY
Tap any letter to hear just that one — the quickest way to learn the rhythm.
The Learn tab has the full alphabet, the timing rules that make the silences
matter as much as the marks, and five things that actually work for memorising
it.

PRIVATE BY DEFAULT
No account. No advertising. No analytics. Nothing you type, say or key ever
leaves your phone.

Built in the open. English, Brazilian Portuguese and Spanish.

App Store: https://apps.apple.com/app/id6805992452
Google Play: https://play.google.com/store/apps/details?id=com.rogeriodocarmo.morse
F-Droid: https://f-droid.org/packages/com.rogeriodocarmo.morse/
```

---

## Português (Brasil)

```text
O OmniMorse transforma texto em código Morse e código Morse de volta em texto.

Digite uma mensagem e veja ela virar pontos e traços, letra por letra. Fale em
voz alta e deixe o aparelho transcrever. Ou toque você mesmo numa tecla que
mede quanto tempo você segura — rápido para um ponto, mais longo para um traço
— com um limite que você ajusta à sua velocidade.

QUATRO JEITOS DE ENVIAR
Uma mensagem pode sair como som, como o flash da câmera, como a tela piscando
ou como vibração. Ligue e desligue qualquer um deles, mesmo com a mensagem em
andamento. Todos correm juntos, no mesmo compasso, a partir de um único
relógio.

APRENDA DE VERDADE
Toque em qualquer letra para ouvir só ela — o jeito mais rápido de aprender o
ritmo. A aba Aprender tem o alfabeto inteiro, as regras de tempo que fazem os
silêncios contarem tanto quanto as marcas, e cinco coisas que funcionam de
verdade para memorizar.

PRIVADO POR PADRÃO
Sem conta. Sem anúncios. Sem analytics. Nada do que você digita, fala ou toca
sai do seu aparelho.

Feito às claras. Em inglês, português do Brasil e espanhol.

App Store: https://apps.apple.com/app/id6805992452
Google Play: https://play.google.com/store/apps/details?id=com.rogeriodocarmo.morse
F-Droid: https://f-droid.org/packages/com.rogeriodocarmo.morse/
```

---

## Notes on the two images

**`banner-2048x1152.png`** — 2048×1152, 40 KB, well inside Play's 6 MB limit.

⚠️ **Everything that matters sits inside YouTube's 1546×423 safe area**, centred.
That is the only region guaranteed to survive: a TV shows the full 2048×1152, a
desktop crops to roughly 2048×423, and a phone shows about 1546×423. Anything
placed outside it is decoration that some viewers never see — which is why this
banner is mostly empty ground, and should stay that way.

**Light, to match the app.** Ground `#f5f6f8`, title in `ink #101820`, tagline
in the muted grey the app uses for secondary text, marks in `accent #12a594`.

⚠️ **The mark is recoloured, not the icon pasted in.**
`assets/android-icon-foreground.png` is a white silhouette drawn for the teal
icon background — dropped onto light ground it is invisible. Its alpha is
reused as a mask over `accentDeep #0d7d70`, which is how the app draws the same
mark on its own light surfaces.

The SOS marks are drawn as filled shapes, not typed. A mono font's hyphen is a
hyphen: thin, high and short, and it read as a rendering artefact. These match
the proportions the app itself draws — dot 16px, dash 48px.

⚠️ **A dark variant was built first and rejected** — it looked good against
YouTube's chrome but did not look like the app. If you ever want it back, the
change is the background to `#101820`, the title to white, and the mark left
white rather than recoloured.

**`watermark-150x150.png`** — 150×150 RGBA, 3.4 KB.

⚠️ **It carries its own ink disc rather than being a white mark on transparency.**
The watermark sits bottom-right over the promo video, and that footage is mostly
the app's light interface — a white-on-transparent mark would disappear into it.
A disc rather than a square because a square in a video corner reads as a
sticker.

Both are built from `assets/android-icon-foreground.png` and the app's own
fonts (Plus Jakarta Sans, DM Mono) and palette (`ink #101820`,
`accent #12a594`), so they match the app rather than approximating it.

## Note on the video thumbnail

**`store-assets/0.3.7/video/promo-youtube-thumbnail-1280x720.<locale>.png`** —
YouTube's own custom-thumbnail size
(16:9, min 640px wide). This is separate from what Play shows: per
`notes/VIDEO.md`, Play reuses `play-feature-graphic.png` itself as the promo
video's poster there, with a play button over it — this PNG is only ever
seen on YouTube (search, suggested videos, channel page).

⚠️ **The mark is lifted pixel-for-pixel from `store-assets/listing/graphics/play-feature-graphic.png`**,
not redrawn — cropped to its bounding box, then turned into a white alpha
mask by luminance threshold (so it can sit on a freshly rendered gradient at
a different aspect ratio without carrying mismatched background pixels).
Same reasoning as the banner/watermark notes above: match the app, don't
approximate it.

**Gradient colors sampled directly from the feature graphic's four corners**
(`#119c8c` top-left → `#095c53` bottom-right, diagonal), rather than
guessing at `accent`/`accentDeep` — the shipped asset is gradient, the
named tokens are flat, and sampling avoids the two drifting apart.

Regenerate by re-running the crop → alpha-mask → composite script (not
checked in here as a standalone file — recreate from this description if
needed): extract `play-feature-graphic.png`'s logo region, luminance-mask it
to alpha, composite onto a fresh 1280×720 diagonal gradient
(`#119c8c` → `#095c53`), then overlay "OmniMorse" (Arial bold, 84px, white,
at roughly x=660) and "Encode. Decode. Learn." (Arial, 40px, `#eafaf6`,
below it) — sized and positioned to clear the mark on the left with margin
on both sides at small preview sizes.
