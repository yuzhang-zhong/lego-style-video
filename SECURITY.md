# Security Policy

## Reporting a problem

Please open an issue at https://github.com/yuzhang-zhong/lego-style-video/issues.
If the details should not be public, open an issue that only asks for a private way to reach me and leave the details out. I'll reply there.

Fixes go to the `main` branch; only the latest release is supported.

## What the plugin does on your machine

LEGO Style Video is a Markdown skill plus Node.js scripts under `skills/lego-style-video/scripts/`. The scripts have no npm dependencies.

- **Reads:** the episode spec, story and prompt files you pass, and the references and textures bundled in the skill.
- **Writes:** rendered keyframes, GIF/MP4 files, storyboards, edit lists and prompt packs go to the paths you give (`--out-dir`, `--out`). Without `--out-dir`, a render goes to an `assets/` folder next to the spec, with raw frames in a `.render_tmp` folder inside it (or `--raw-dir`). Rendering the built-in demo reel writes inside the skill folder.
- **Network:** none. The scripts make no network requests, need no API keys and send no telemetry.
- **Other programs:** to encode video and audio the scripts run `ffmpeg` from your `PATH`. Long renders start extra Node.js processes of the same script to split the work. On Windows, the sheet and demo-reel steps run the bundled `compose_boards.ps1` with `powershell -ExecutionPolicy Bypass`, which skips the execution-policy prompt for that one bundled script.

## External video models

The prompt packs are text for you to paste into Kling, Seedance, Hailuo, Wan, Runway or another service. The plugin never calls those services. Whatever you paste there, and any images you upload, follow that service's terms and privacy policy.

Your coding agent reads the story and spec text you share with it, so that text goes wherever the agent sends its context, for example to the model provider you use.
