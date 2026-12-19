# Oddly Satisfying

Render a seeded 2–5 minute vertical film with Three.js cameras, procedural animation, and a stereo Tone.js score. Each run writes a plan, JPEG storyboard and verified H.264/AAC video in a new `out/take-*` directory. The studio runs locally on the CPU.

## Render Wildfire

Use Node.js 22 or newer, npm, a C++17 compiler available as `c++`, and FFmpeg with `libx264`, AAC and `ffprobe`. Run from the repository root.

```sh
npm ci
npm test
npm run studio -- render episodes/wildfire.json --board
npm run studio -- render episodes/wildfire.json --shot 1 --draft
npm run studio -- render episodes/wildfire.json --width 720 --fps 30
```

Wildfire opens on twisting flame sheets, cuts through a recursive city and reflective magnetic liquid, then pulls the fire into one ember. The renderer compiles its native scene code on first use in each run.

| Option | Result |
| --- | --- |
| Default | 1080×1920 at 60 fps, `episode.mp4` |
| `--board` | Stop after `board.jpg`, one frame per shot in reading order |
| `--draft` | 360×640 at 24 fps, `draft.mp4` |
| `--shot N` | Preview one shot, counting from 1, with its original seed |
| `--width 720` or `--width 1080` | Full render width, fixed 9:16 aspect |
| `--fps 24`, `30` or `60` | Override frame rate |

A single-shot preview keeps the full plan in `episode.json`. Pass the plan back to `render` to make the full film. For video renders the studio checks dimensions, frame count, codecs, stereo audio at 48 kHz, and duration before publishing the output file.

## Direct a new episode

**In a Devin session**, give the agent a brief like this one.

> Use this repo to direct a two-minute film about a cold blue fire fighting an amber one. Start with opposing jets. Increase turbulence in steps. Collapse the last plume. Write a seeded plan using Wildfire as the format, render and inspect the board, revise weak shots, then render at 720×1280 and 30 fps. Return the MP4 and plan.

The agent can author the plan and run `render` directly using the session's model. The renderer works offline once installed.

**With Claude Code**, install the CLI, sign in with your subscription, and check `claude auth status`. Running `direct` uses two noninteractive Claude calls plus any validation retries. The second call can read the rough storyboard.

```sh
npm run studio -- direct "A 120-second firestorm. Violet and copper flames break into vortices and collapse." --width 720 --fps 30
```

**With the Anthropic API**, set `ANTHROPIC_API_KEY` in the environment and add `--api`. API usage is billed separately. Set `ANTHROPIC_MODEL` to override the default `claude-sonnet-4-6`.

```sh
npm run studio -- direct "A three-minute glass and ferrofluid experiment" --api --board
```

The director validates an initial JSON plan, renders `rough.jpg`, then asks the model to refine the cut using the board, timing and sound event counts. Each pass gets up to three attempts, with validation feedback. The final plan drives the same rendering pipeline as the examples.

## Shot controls

A plan has a `title`, integer `seed` and 5–37 `shots` totaling 120–300 seconds. Each shot needs `scene`, integer `seconds` (8–24), `count` (4–10), `energy` (0–1), signed `twist` (−1 to 1), `mode` (3–8), MIDI `root` (45–60), `background` and 2–10 `colors` in `#rrggbb` format. Count, mode and root are integers. See `src/plan.js` for validation.

| Scene | Motion and controls |
| --- | --- |
| `pyre` | Mode 3–8 selects rising column, opposing jets, eruption, arch, cyclone or collapse. Energy scales turbulence. Count sets the number of translucent sheets. Use two flame colors over near-black. |
| `arcology` | Recursive city flythrough. Mode sets recursion depth up to 5. Twist rolls the camera. |
| `ferro` | Procedural magnetic waves with ray-traced reflections. Set `form` to `crystal`, `lens`, `fold` or `vortex`. |
| `tide` | Glass balls displace a shallow-water surface. Mode controls wave speed. Set `burst: true` for a tank rupture. |
| `tumbler` | Growing disks in a rotating enclosure. Mode sets side count. Set `glass: true` for refraction and reflections of neighboring balls. |
| `cathedral` | Nested eyes and ribs. Count sets radial layers. |
| `iris`, `stack`, `wave` | Timed rotating gates, falling polygons and synchronizing piston arrays. |

The liquid tank integrates a one-dimensional height field with buoyancy and contact events. The magnetic surface and flames use stylized procedural fields. The flame renderer projects warped 3D sheets into an additive light buffer. Drum hits follow the same time envelope as the flame surges.
