# Changelog

## 1.0.0

- Initial release of `lego-style-video`, an independent open-source Agent Skill and zero-dependency Node.js 18+ 3D brickfilm stop-motion renderer and prompt toolkit.
- Authentic LEGO minifigure SDF geometry in `scripts/render_preview.mjs`: cylindrical glossy ABS head with unbranded recessed hollow top stud, tapered trapezoidal torso (`sdTrapezoidTorso`), angled curved arms with cylindrical wrist pegs and 3D C-shaped claw hands (`sdMinifigCClaw`), T-shaped hip divider with hinged dual legs and front toe steps, molded ABS headgear/hairpieces, and real 3D raised circular baseplate studs.
- Two-layer Minifigure DNA (`Visual DNA` + `Performance DNA`), 10 minifigure archetypes, 4 brick-built companions, Cast Acting Sheets, and `256×256` avatar crop generation (`scripts/minifig_spec.mjs`).
- Acting-first prompt compiler for `local3d`, Kling, Seedance/Jimeng, Hailuo, Wan, Sora, and Runway (`scripts/shot_compiler.mjs`).
- 10-gate Unicode-safe anti-drift & readability linter (`scripts/drift_check.mjs`) blocking human five-finger hands, Roblox R6 box-body/studless-floor fusion, Minecraft voxels, rubbery noodle limbs, embossed brand wordmarks, and low-contrast thumbnails.
- Six built-in 9:16 brickfilm example packages (`monday-brick-alarm`, `space-crater-mission`, `city-police-chase`, `cozy-brick-bakery`, `master-builder-tower`, `castle-dragon-duel`) plus a controlled A/B acting study (`subway-acting-versus-baseline`).
