# Changelog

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
