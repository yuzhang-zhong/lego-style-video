# AFOL Acting A/B Study: The Last Missing 2×2 Brick

Both offline 3D brickfilm animatics share the **exact same minifigure cast (Master Bob + Classic Smiley), green studded workbench, unfinished red-and-white micro-rocket, camera framing, and 15-second timing**:

- **Geometry-Only Baseline** (`baseline_spec.json` → [`missing_last_piece_baseline.mp4`](assets/baseline/missing_last_piece_baseline.mp4)): passes all 8 LEGO geometry gates (trapezoidal torso, open hollow top stud, C-claws, T-hip legs, studded workbench), but flags `WARN` on **Acting Gates 9–10** because both minifigures stare blankly forward with no `gazeTarget` or camera-facing C-claw cue.
- **Acting-Rich Version** (`acting_rich_spec.json` → [`missing_last_piece.mp4`](assets/acting_rich/missing_last_piece.mp4)): adds `beatIntent`, directional pupil tracking (`gazeTarget: "last_brick"` / `"smiley"`), asymmetrical eyebrows (`left-up-right-down`, `worried`, `right-up-left-down`), 8°–12° torso attitude shifts, and explicit C-claw gestures (`point` / `present`), passing **all 10 gates** including `64×64` PNG crop contrast.

<p align="center">
  <a href="assets/baseline_vs_acting_comparison.en.png"><img src="assets/baseline_vs_acting_comparison.en.png" width="510" alt="Side-by-side comparison of geometry-only baseline vs. instant-acting brickfilm Shot 01" /></a>
</p>

## Files in This Study

- Baseline: [`baseline_spec.json`](baseline_spec.json) · [`drift_baseline.md`](drift_baseline.md) · [`storyboard_sheet.en.png`](assets/baseline/storyboard_sheet.en.png) · [`missing_last_piece_baseline.mp4`](assets/baseline/missing_last_piece_baseline.mp4)
- Acting-Rich: [`acting_rich_spec.json`](acting_rich_spec.json) · [`drift_acting_rich.md`](drift_acting_rich.md) · [`cast_acting_sheet.en.png`](assets/acting_rich/cast_acting_sheet.en.png) · [`storyboard_sheet.en.png`](assets/acting_rich/storyboard_sheet.en.png) · [`missing_last_piece.mp4`](assets/acting_rich/missing_last_piece.mp4)
