# RAILHOP film: brief for block editors

The film is a vertical (1080×1920, 30 fps) hackathon video (GIW26, judged on the video, deadline Sat 5 Dec 2026).
Blocks are edited in parallel and merged later. The trailer is done: `src/Trailer.tsx` (+ `src/kit.tsx`) is the **style reference**. Render it or read its stills (`out/stills/`) before you design anything.

## Hard rules from the director (the user)
1. **No emojis anywhere.** No Twemoji or emoji icons. Use typography, drawn SVG shapes, real photos and screenshots instead.
2. **Don't write the obvious.** No labels like "Option 1", "Walk", "Start", "Arrived", "for just 3 km", "36 min on foot" pills. Text only where it adds something the picture doesn't say.
3. **Premium.**
   - Use big-word manipulation: letters slam in (`Slam` in Trailer.tsx), and words sit **behind** people using cut-out layers, with 3D tilt (`rotateY`/`rotateX` with perspective).
   - Use the cinematic grade: footage is already graded the same way.
   - Avoid cheap stamps, boxes and clip-art.
4. **Voice first.** The voice must be clearly louder than everything else: aim for at least 10 dB above the music+SFX bed on every phrase.
   - Duck SFX to 30% while someone speaks (see `setSfxDuck` in kit.tsx).
   - Put impacts in the gaps between phrases, not on words.
5. **Same text theme as the trailer:**
   - headlines: Anton, uppercase;
   - captions: Montserrat 900, uppercase, one word at a time, 72 px, y≈1640, yellow for key words;
   - colours: `YELLOW #FFD23F`, `RED #FF3B3B`, `INK #0B0B0F`.
6. **Real data only.**
   - Every number on screen must come from the project's sources (below). Never invent figures, temperatures or times.
   - Simulated things (bikes, bookings) are labelled as such in the app; keep those labels if they appear in a recording.
   - `assets/video/hero-dive.mp4` must carry the small label "AI illustration".
7. **Don't touch the presenter's speech.** Your block's source mp4 is the director's own cut, with cleaned voice already on it. Keep its audio timeline intact (no cuts inside words, no reordering). You may:
   - cut away to B-roll, screenshots or graphics over the voice;
   - punch-zoom;
   - re-frame;
   - put text behind the presenter.

## When a scene needs no person on screen: the collage theme
- **Reference:** `/Users/khalid/Downloads/9b7d8d69-51a8-4aab-a0d6-2df2bb26f0ef.MP4`. Analyse it (contact sheet + motion). It is a documentary paper wall:
  - a beige paper board with pinned photos, newspaper clippings, tape and small paper label tags;
  - **one continuous, connected wall** that the camera glides across (no hard cuts between items);
  - multi-layer parallax: background paper, mid items, foreground pins/tape and shadows.
- Build it as real layers in Remotion: paper textures, photo cards with shadows, tape, pins, torn edges. Get free premium textures and assets from the internet; Mixkit, Wikimedia Commons, Unsplash/Pexels-style free licences are fine. Record each asset's licence in your notes.
- The skill `~/.claude/skills/khalid-editing-creatives/styles/collage/` (BOARD.md, DOCUMENTARY.md, STYLE.md, kit/) documents this exact look. Read it and reuse its ideas.

## Research papers, methods, algorithms, data: show them
Whenever the voice names a paper, method, algorithm or dataset:
- Show a **real sample or screenshot**: the paper's first page or abstract, the dataset page, a map of the data.
- Show a **QR code to the real URL**, in a fancy way: e.g. a pinned polaroid or index card on the collage wall, with the QR, a short title and the source name.
- Generate QR codes locally (`python3 -m venv` in your own scratch dir, then `pip install segno`). Do not `npm install` anything inside `~/projects/railhop-video` (other agents share it).

Sources (all real, use these URLs):
- `~/projects/cairo-lastmile-micromobility/docs/DATA_SOURCES.md` and `docs/REFERENCES.md`:
  - OpenStreetMap / Geofabrik;
  - WorldPop 100 m;
  - CAPMAS census via cairo-demand-surface;
  - Transport for Cairo OD survey (22,220 interviews);
  - Google / Microsoft buildings;
  - TomTom routing;
  - Hakimi 1964 (p-median);
  - Church & ReVelle 1974 (MCLP);
  - the arXiv papers listed there.
- Local PDFs: `/Users/khalid/Downloads/Related_Research_Papers_LastMile_and_Solar/1_Last_Mile/`.
- Figures and the business case: `~/projects/railhop/shared/data/` (e.g. `business_case.json`) and `~/projects/cairo-lastmile-micromobility/docs/` (BUSINESS_MODEL, OR_MODEL).
- If a script line has no source (e.g. a ridership number with no published source), do not attach a QR to it and say so in your notes.

## Product visuals: the app, the GIS map, the site
Repo `~/projects/railhop` (read-only):
- `site/out` is the static 3D story website;
- `app/dist` is the PWA (demo mode);
- `map` is the GIS analysis map;
- `assets/images/*.webp` are illustrations;
- `assets/models/*.glb` are 3D models;
- `assets/video/hero-dive.mp4` is an AI illustration.

Record real screen footage with Playwright. Chromium is cached in `~/Library/Caches/ms-playwright`; install the `playwright` npm package in **your own scratch dir**, not in railhop-video.
- Serve with `python3 -m http.server` on **your own port** (block 03/04: 8101, block 07: 8102, block 08/09: 8103).
- Phone UI: record at a phone viewport (e.g. 430×932 @3x).
- 3D, map and hero: record at 1080×1920, or larger and crop.
- Smooth scripted camera moves and scrolls; no jittery mouse.

## Files: stay in your lane
- Write only to:
  - `src/blocks/<BLOCK_ID>/` (your components);
  - `src/entry-<block_id>.ts` (your own `registerRoot` with your composition id `Block<ID>`);
  - `public/blocks/<block_id>/` (your media);
  - `out/blocks/<block_id>/` (renders, stills, notes).
- You may **import** from `src/kit.tsx`, but do not edit `kit.tsx`, `Trailer.tsx`, `Root.tsx` or `index.ts`. Copy helpers into your folder if you need changes.
- **No git commands.** The lead commits.
- Shared media you may use read-only:
  - `public/sfx/*.mp3` (Mixkit, free licence);
  - `public/fonts`;
  - `public/music/deep_urban_vocalgap.mp3`.
- Person cut-out tool (Apple Vision), prebuilt: `/private/tmp/claude-501/-Users-khalid-Downloads/5f5000ef-8bcc-4012-a686-f3e254e22291/scratchpad/pm/personmask <framesDir> <masksDir> accurate 2.0`. Frames are jpgs and masks come out as pngs. Then alphamerge into a VP9 webm with `yuva420p` (see how `public/media/*_person.webm` were made: ffmpeg alphamerge, `-c:v libvpx-vp9 -pix_fmt yuva420p -auto-alt-ref 0`).
- Render with `npx remotion render src/entry-<id>.ts Block<ID> out/blocks/<id>/<id>.mp4 --codec h264 --crf 16 --concurrency=2`. Use concurrency 2, because other agents render at the same time.
- Music: the film has **one continuous music bed** added at merge. Render your block **without music** (voice + SFX only). Also expose a `withMusic` input prop for a preview render using `deep_urban_vocalgap.mp3` at volume 0.085 under voice / 0.38 in gaps.
- Deliver:
  - `out/blocks/<id>/<id>.mp4`;
  - `out/blocks/<id>/stills.jpg` (a contact sheet);
  - `out/blocks/<id>/NOTES.md` with the timeline, every asset with its licence and URL, every QR target, and anything you could not source.

## Quality bar
Check your own render before reporting:
- a contact sheet of frames;
- transcribe the audio and confirm the voice is intact (mlx-whisper works with `/Library/Frameworks/Python.framework/Versions/3.13/bin/python3`, model `mlx-community/whisper-large-v3-turbo`);
- measure the voice-vs-bed ratio.

Report honestly what is unfinished.

## Added by the director
- Show the website's **3D hero scenes** where they fit, recorded from `~/projects/railhop/site/out`: the 3D student walking the 36 minutes, the monorail, the rider, bike points.
- Show the **real app UI and process** (flows from `~/projects/railhop/app/dist`) wherever the voice touches them.
