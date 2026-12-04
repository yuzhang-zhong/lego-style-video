# Brick Subway A/B Study: Geometry-Only Baseline vs. Instant-Acting

Both offline 3D brickfilm animatics share the exact same minifigure cast, studded teal subway car, camera framing, and 15-second timing:

- **Geometry-Only Baseline** (`baseline_spec.json` → [`brick_subway_baseline.mp4`](assets/baseline/brick_subway_baseline.mp4)): passes all 8 LEGO geometry gates (trapezoidal torso, open hollow top stud, C-claws, T-hip legs, studded brick seat), but flags `WARN` on **Acting Gates 9–10** because Mo looks straight ahead with static posture and no `gazeTarget` or camera-facing C-claw cue.
- **Acting-Rich Version** (`acting_rich_spec.json` → [`brick_subway_scramble.mp4`](assets/acting_rich/brick_subway_scramble.mp4)): adds `beatIntent`, directional pupil tracking (`gazeTarget: "empty_seat"` / `"smiley"`), asymmetrical eyebrows, 8°–10° torso attitude shifts, and camera-facing C-claw gestures (`point` / `clip`), passing **all 10 gates** including `64×64` PNG crop contrast.

<p align="center">
  <img src="assets/baseline_vs_acting_comparison.en.png" width="840" alt="Side-by-side comparison of geometry-only baseline vs. instant-acting brickfilm Shot 01" />
</p>

## Files in This Study

- Baseline: [`baseline_spec.json`](baseline_spec.json) · [`drift_baseline.md`](drift_baseline.md) · [`storyboard_sheet.en.png`](assets/baseline/storyboard_sheet.en.png) · [`brick_subway_baseline.mp4`](assets/baseline/brick_subway_baseline.mp4)
- Acting-Rich: [`acting_rich_spec.json`](acting_rich_spec.json) · [`drift_acting_rich.md`](drift_acting_rich.md) · [`cast_acting_sheet.en.png`](assets/acting_rich/cast_acting_sheet.en.png) · [`storyboard_sheet.en.png`](assets/acting_rich/storyboard_sheet.en.png) · [`brick_subway_scramble.mp4`](assets/acting_rich/brick_subway_scramble.mp4)
