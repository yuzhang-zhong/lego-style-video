# External Video-Model Brickfilm Playbook / 主流视频模型乐高定格参数手册

Run the offline local 3D renderer (`scripts/render_preview.mjs`) first to verify minifigure geometry, C-claw prop alignment, pupil gaze, and shot timing. When upgrading keyframes in an external I2V/T2V video model, use these settings. The model list itself lives in [`scripts/engines.mjs`](../scripts/engines.mjs); `npm run validate` fails if a doc names a retired model without marking it legacy.

| Model | Recommended Mode | Clip Trim | Motion & Stop-Motion Tips |
| --- | --- | --- | --- |
| **Local 3D (`local3d`)** | Direct offline render (`--spec`) | Exact beat durations | Zero API keys, zero drift, real 3D baseplate studs, synthesized brick-click audio |
| **Kling (可灵)** | First-Frame I2V (`Standard/Pro`) | 5s native → trim to 3.5–4s | Keep Motion Relevance `0.45–0.55`; lead with `12fps stop-motion animated on twos`, keep `Roblox flat box hands, human fingers` in negative |
| **Seedance 2.6 / Jimeng (即梦)** | First + Last Frame I2V, or one prompt for the whole story | 4–30s, any whole second | Anchor both opening and ending poses so the trapezoidal torso and headgear never morph mid-shot |
| **Hailuo MiniMax (海螺)** | Director I2V | 6s native → trim to 3.5–4s | Prefix exactly one camera bracket tag (`[Push in]`, `[Pan right]`, `[Static shot]`, `[Shake]`) |
| **Wan 2.6 (通义万相)** | First-Frame I2V | 5s native | Bilingual EN+ZH prompt keeps ABS specular highlights crisp; avoid >1 primary motion verb |
| **Sora (legacy, discontinued 2026)** | Old prompt packs only | 5s native | Specify `50mm macro tabletop stop-motion photography, rigid ABS plastic joints, zero motion blur smearing` |
| **Runway Gen-4** | Image-to-Video | 5s native | Keep camera speed low (`2–4 / 10`) so raised baseplate studs stay geometrically locked |

## Seedance 2.6: the whole story in one generation / 一次生成整条

Seedance 2.6 (Dec 2026) makes clips of 4 to 30 seconds with sound, so a 15 or 30 second story fits in one generation. With `--engine seedance`, `shot_compiler.mjs` adds that prompt at the end of the storyboard (`onePass` in `--json`) whenever the story is 30 seconds or shorter. It names the look once and then gives each shot a line with its time window.

- **Cuts** have no switch of their own. They come from the prompt: numbered shots with times, such as `Shot 2 [0:04–0:08]`, and the words "hard cuts". ByteDance's own [Seedance 2.6 tutorial](https://ark.volcengine.com/region:cn-beijing/docs/seedance-2-5-and-2-6) writes them this way.
- **Sound** comes out with the picture. Put spoken lines in double quotes, once, in the shot where they are said. Sound notes from the storyboard go into the prompt when they are in the same language.
- **References**: up to 30 images, 10 videos and 10 audio clips in one request. Attach the turnaround sheet and say which character it shows. How you point at it in the prompt (`@图片1`, `[Image1]`) depends on the site you use.
- **When to stay with single shots**: a shot keeps drifting, you need an exact cut point, or your site still runs an older Seedance version with shorter clips. Cut times in one generation are a request to the model, not a guarantee.
