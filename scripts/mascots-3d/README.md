# Rico's 3D mascots

The Rico Crew (Rico, Glo, Kami, Bolt, Spike, Lux) are modelled as signed distance fields and ray-marched in a WebGL2 shader, then saved as images. No 3D app is needed: headless Chrome renders
them.

```sh
node scripts/mascots-3d/render.mjs all open,closed,happy 1024   # writes scripts/mascots-3d/out/*.png
python3 scripts/mascots-3d/export.py                              # writes public/mascots/*.webp (384px)
```

- `characters.mjs`: one entry per creature: its shapes, colours, face (eyes, mouth, blush) and decals.
- `shader.mjs`: lighting (key, fill, rim, sky), soft shadows, ambient occlusion, plush fur, glossy bead eyes.
- Frames: `open` (eyes open), `closed` (sleeping and the blink), `happy` (smiling eyes). The app swaps them to blink
  and to show moods; `src/components/rico-mascots/RicoMascot.tsx` picks the frame.

It needs Playwright (`npm i -g playwright`, or point `PLAYWRIGHT_MODULE` at an install) and Chrome (`CHROME_PATH`).
Render one creature while working on it: `node scripts/mascots-3d/render.mjs kami open 512`.

## The look, so new characters fit

- Chibi proportions: the head is most of the body; eyes sit low and wide.
- Eyes: glossy black beads with a big catch-light up-left and a small one down-right. Never pupils.
- Every body has a texture: fur (Rico, Bolt), scales (Kami), spines (Spike), sparkles (Glo), freckles (Lux).
- One gold accessory each, in the app icon's gold, saying what the bot does: lantern bulb (Scout), paintbrush
  (Designer), hard hat (Builder), star badge (Guard), glasses (Research). Rico, the Chief, wears none.
- Same studio light for all: warm key from the upper left, cool fill, rim from behind, soft ground shadow.

The earlier cryptid set (Wendigo Whisper, Chupacrab, Krakenling, Gloomgazer, Nessie) stays selectable from its
saved frames in `public/mascots`; its model code is in git history.
