# Changelog

## 1.5.0

- **One Seedance 2.6 prompt for the whole story.** `--engine seedance` now ends the storyboard with a single timed prompt that covers every shot, for stories up to 30 seconds. The prompts for single shots are still there.
- **Clearer `--engine` errors.** A name the compiler doesn't know used to fall back to the local renderer without a word. Now it stops and lists the names you can use. `jimeng` works as another name for `seedance`.
- **Sora is marked legacy.** OpenAI shut it down in 2026. Old prompt packs still compile, with a warning.
- **Corrected render requirements.** Frames, GIF and MP4 export work on Windows, macOS and Linux. The turnaround, acting and storyboard sheets still need Windows, and the docs now say so.
- **Installs as a Codex plugin**, and `SECURITY.md` lists what the skill reads, writes and runs.

If you have scripts that pass a misspelled engine name, they will now exit with an error instead of compiling for `local3d`. Rendering has not changed since 1.4.0.

### Details

- **Shorter `llms.txt`, generated `llms-full.txt`**: `llms.txt` is now a plain summary with links, and `llms-full.txt` is built from it and the README by `scripts/build_llms.mjs`; `npm run validate` fails when it is stale. The local discovery check no longer requires query phrases to appear in the docs, which is what had filled them with keyword lists.
- **Seedance 2.6** (`scripts/engines.mjs`): the `seedance` entry now carries what the model does in one generation (4 to 30 seconds, cuts between shots, sound with the picture). `onePassPrompt` turns any story that fits into one timed prompt, and the storyboard prints it after the single-shot prompts (`onePass` in `--json`). Other engines and longer stories are unchanged.

## 1.4.0

- **Character looks** (`scripts/look_kit.mjs`, new; see `references/character-looks.md`): every cast member can look different and the look can be written in words. `"theme3d": "auto"` (or `CAST: ava=auto:Ava`) generates a coherent outfit: top, bottoms, shoes, hair colour and style, skin, sometimes a hat or a face detail. Generated looks change per episode (seeded by `lookSeed`, else the title), stay the same on every re-render, and are kept apart (no two near-identical tops, no repeated hair).
- **Looks in words**, English or Chinese, on any cast member: `"look": "red hoodie, blue jeans, black ponytail, glasses"` / `红色卫衣、牛仔裤、黑色马尾、戴眼镜`. On a preset only the named parts change; on `auto` the named parts are kept and the rest is chosen to go with them. About 60 colour names with light / dark / pastel, 11 tops, 5 bottoms, stripes / plaid / star / heart, 12 hairstyles, 8 hats, glasses, sunglasses, beard, mustache, freckles and blush, skin tones and `kid`. An inner top named with a jacket, coat or suit shows underneath it. `preset~2` (or `variant=2`) is the preset in another colourway.
- **Director**: `look=red hoodie+black ponytail` on a CAST entry, `LOOK <id>: …` lines and `LOOKSEED: …`. The shot list header gains a **Cast looks / 角色造型** line saying what each dressed member wears. `resolveEpisodeLooks(spec)` and `describeEpisodeLooks(spec, lang)` in `render_preview.mjs` give the same for tools.
- **Minifig rendering**: moulded hairpieces for buzz, short, spiky, curly, long, ponytail and pigtails (with a coloured tie), bun and side part next to the classic messy and bob pieces; a hat hides the crown while long hair and tails hang below it. New torso prints (open jacket over an inner top, suit with shirt and tie, tank top, dress with a skirt piece, buttons and collar, plaid, a star, a heart, overalls with straps and buttons; stripes take the accent colour), printed shorts and skirts with bare lower legs, printed shoes, coloured cap, beanie, top hat, crown, headphones and bow, LEGO's yellow and nougat skin tones, `kid` on the short legs, and face prints for glasses, sunglasses, beard, mustache, freckles and blush. Cast entries also take friendly `colors` / `palette` (`shirt`, `pants`, `hair`). Plates are re-rendered once (`PLATE_RENDERER_VERSION`).
- **What changes for existing scripts**: nothing. A cast member without `auto`, `look` or `~N` renders exactly as in 1.3.0; explicit colours (`colors`, `palette`, `customPalette`) still win over a look.
- Tests: `tests/look_tests.mjs` (parsing in both languages, layering, seeds, keeping a cast apart, the renderer's cast looks, the director's LOOK lines).

## 1.3.0

- **Director (`scripts/director.mjs`, `npm run direct`)**: a plain-text screenplay becomes a covered, blocked and paced `episode.json`, a director's shot list and a story-arc chart. Establishing wides per set, two-shot then singles with the 180° rule, reaction cutaways, macro inserts, no jump cuts, reading-time dialogue shots, cold opens, time skips and calls to action, on brickfilm sets (`build_table`, `bedroom`, `kitchen`, `space_crater`, `castle_bridge`, `studio`).
- **Film-grammar cameras and acting (`cinema_rig.mjs`, `acting.mjs`, `spring_motion.mjs`)**: `shot.camera` takes `size` / `subject` / `angle` / `lens` / `move` / `focus` and is solved against the blocking at every instant, with hand subjects (`bob:hand_r`), insert shots that leave nearby minifigs out, and `foreground` bricks for depth. Minifigs gain breathing, blinks, talking mouths, gaze, head roll, gestures and an optional `--motion bounce`. New minifig poses `waddle` and `build` / `snap`, plus `wave`, `slam`, `pour`, `push_cart`, `zombie_walk`, `hang`, `fall_rigid`, `faceplant`, `plank_fall`, `head_turn` and `sword_slash` on the episode engine.
- **Edit and finish (`edit_pipeline.mjs`, `film_finish.mjs`)**: depth plates, a timeline with transitions, ASS captions, a time / place slate chip (`shot.slate`), the title over the last picture (`spec.endTitle`), a synthesized score with brick SFX (`brick_click`, `clatter`, `stud_step`), delivery at -14 LUFS, film-look LUTs, bloom and grain. Stop motion on twos by default (12 pictures a second held over 24 fps; `--stop-motion 8|12|off`).
- **Tabletop look**: a new `tabletop` light preset (warm window key, cool fill, warm rim, deep contact shadows, plastic that keeps its colour in the shade), a warmer workbench set, and a macro depth of field scaled to minifig size on every cinematic shot.
- **Free-form props (`scene_kit.mjs`)**: `spec.assets`, inline `parts` and `spec.dressing[]`, with studded `brick`, `plate` and `tile` parts (`studs: [2, 4]`) at minifig scale and baseplate floor names.
- **Physical comedy and blocking**: a faceplant never falls into the lens: it lands in profile or away from the camera, clear of the onlooker (the camera swings past them and looks down), and behind the build table it becomes a `headdesk` onto the bricks. Entering minifigs are never parked behind someone. A beat can set its own transition (`transition=smash_cut`). Walks curve downstage around anyone in the way (`viaPos`), and entrances and exits play in a held frame (`camera.hold`). Cameras gain an eased spring arm that keeps the lens out of walls, one steady sightline swing per shot instead of a per-frame one, whole-body framing for a minifig on the floor, and an automatic foreground brick that covers no one.
- **Audits**: `drift_check.mjs --pack` adds Gate 11 (cinematic grammar), Gate 12 (shareability, advisory) and Gate 13 (story arc, advisory).
- **Speed**: episode plates trace a coarse grid and refine only edges, minifig palettes resolve once per frame, and the SDF helpers avoid `Math.hypot`; a 360×640 plate dropped from 20–70 s to about 5 s.
- New reference `references/director-episode-engine.md`; `--help` lists the episode options.

## 1.2.0

- **Cinematic Brickfilm Storytelling & Atmosphere Engine (`scripts/render_preview.mjs`, `compose_boards.ps1`, `references/cinematic-brickfilm-craft.md`)**:
  - Added shot-reverse-shot 6-shot grammar (`ECU ↔ Macro Insert ↔ Wide Master`) plus comedic `"cutToBlack": true` smash-cut beats, lower-third cinema subtitles (`cinemaMode: true`), title overlays, and dark-slate `3×2` storyboard contact sheets (`darkBoard: true`).
  - Added three motivated atmospheric lighting & skybox pipelines: `warm_room` + `warm_sun` (backlit sunlit window), `rainy_bokeh` + `rainy_night` (14 layered warm-amber & cool-cyan circular city bokeh discs + animated falling rain streaks), and `moon_earth` + `lunar_hard` (pitch-black starry sky with soft-bokeh blue-and-green Earth rise).
  - Added molded glossy ABS Orange LEGO Cat (`evalLegoCatSDF` with innocent & half-lidded smug green eyes, white belly oval, and swiping paw), white red-heart brick mug, translucent striped brick umbrella, blooming magenta brick flower, and `suspicious` side-eye squint expression.
  - Upgraded `minifig_turnaround_sheet` with companion pet scale lock on the 3/4 panel, and zoomed `drift_rescue_comparison` into a high-impact close-up face/hand audit.
- **New Flagship Cinematic Examples**:
  - `dont-push-cat` (`《别推》` 6-shot shot-reverse-shot orange cat vs. heart mug & laptop comedy), `rainy-night-umbrella` (rainy bokeh shared umbrella vignette), and `moon-flower-astronaut` (Earth-rise lunar brick flower fable), paired alongside `stepping-on-a-brick`, `brick-separator-rescue`, `brick-ramen-cooking`, and `missing-last-piece-ab`.

## 1.1.0

- **Studio-grade 3D ABS brickfilm visual overhaul (`scripts/render_preview.mjs`)**:
  - Added glossy injection-molded ABS PBR shader with analytical overhead/side studio softbox reflections, dual-lobe clearcoat highlights, colored baseplate bounce GI, 2-tap crease AO, exposure-calibrated ACES filmic tone mapping, and subtle tabletop vignette.
  - Added edge-aware adaptive supersampling anti-aliasing (SSAA), smooth anti-aliased 2D pad-printed minifigure faces & torso prints, and 50mm f/2.8 macro depth-of-field bokeh on distant background studs.
  - Fixed minifigure foot sole alignment (`y = -0.860`) and oriented foot-zone stud occlusion so baseplate studs never clip through rotated toes; added pitch-compensated 3.18mm C-claw prop alignment (mug, wrench, Bright Orange Brick Separator, cleaver, broadsword, heraldic castle shield, victory flag, crystal, 6-brick yellow duck).
  - Upgraded `scripts/compose_boards.ps1` with drop-shadowed comic bubbles, Floyd-Steinberg 160-color GIF palettes, and CRF-18 H.264 MP4 output.
- **Replaced examples with 7 authentic AFOL / LEGO community brickfilm showcases**:
  - `stepping-on-a-brick` (midnight 2×4 red brick meme), `brick-separator-rescue` (Bright Orange Brick Separator popping stuck 2×4 plates), `brick-ramen-cooking` (stop-motion brick food ASMR), `leftover-piece-panic` (speed-build sports car + leftover cyan 1×2 brick), `classic-space-mission` (1979 Classic Space wing-jet spaceship liftoff), `castle-dragon-siege` (sword-and-shield Castle Knight + catapult boulder vs. facing brick-built dragon), and `missing-last-piece-ab` (AFOL workbench A/B acting study).

## 1.0.0

- Initial release of `lego-style-video`, an independent open-source Agent Skill and zero-dependency Node.js 18+ 3D brickfilm stop-motion renderer and prompt toolkit.
- Authentic LEGO minifigure SDF geometry in `scripts/render_preview.mjs`: cylindrical glossy ABS head with unbranded recessed hollow top stud, tapered trapezoidal torso (`sdTrapezoidTorso`), angled curved arms with cylindrical wrist pegs and 3D C-shaped claw hands (`sdMinifigCClaw`), T-shaped hip divider with hinged dual legs and front toe steps, molded ABS headgear/hairpieces, and real 3D raised circular baseplate studs.
- Two-layer Minifigure DNA (`Visual DNA` + `Performance DNA`), 10 minifigure archetypes, 4 brick-built companions, Cast Acting Sheets, and `256×256` avatar crop generation (`scripts/minifig_spec.mjs`).
- Acting-first prompt compiler for `local3d`, Kling, Seedance/Jimeng, Hailuo, Wan, Sora, and Runway (`scripts/shot_compiler.mjs`).
- 10-gate Unicode-safe anti-drift & readability linter (`scripts/drift_check.mjs`) blocking human five-finger hands, Roblox R6 box-body/studless-floor fusion, Minecraft voxels, rubbery noodle limbs, embossed brand wordmarks, and low-contrast thumbnails.
- Six built-in 9:16 brickfilm example packages (`monday-brick-alarm`, `space-crater-mission`, `city-police-chase`, `cozy-brick-bakery`, `master-builder-tower`, `castle-dragon-duel`) plus a controlled A/B acting study (`subway-acting-versus-baseline`).
