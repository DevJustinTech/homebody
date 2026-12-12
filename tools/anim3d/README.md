# anim3d — baked 3D exercise clips

A small pipeline that turns open mocap into the looping demonstrations shown
on the exercise page, rendered on a detailed CC0 human body.

```
tools/anim3d/clips.json      which action, camera, trim and still frame
tools/anim3d/assets/*.glb    CC0 animation rig + detailed body (see assets/README.md)
tools/anim3d/fetch-donors.sh download the open mocap donors into .cache
tools/anim3d/viewer.html     three.js scene (headless only)
tools/anim3d/viewer.js       skinning, retargeting, framing, ink material, outline hull
tools/anim3d/render.mjs      drives Brave frame by frame, screenshots PNGs
tools/anim3d/build.sh        render + ffmpeg -> public/anim3d/clips/*.webp
```

`npm run anim3d` rebuilds every clip. It needs `node`, `ffmpeg`, a
Chromium-based browser (Brave by default; override with `BRAVE=/path/to/chrome`)
and the donor files from `tools/anim3d/fetch-donors.sh`. No Blender, no GPU:
WebGL runs on SwiftShader in headless Chromium.

## How a clip is made

1. The clips are authored on a CC0 UE-style animation mannequin. `viewer.js`
   retargets each one bone by bone onto the detailed body (both rigs share UE
   bone names, so the body keeps its own proportions and rest pose), plays the
   result on an `AnimationMixer`, and samples the skinned mesh to frame the
   whole movement (not the rig's root bone, which would zoom the figure out).
   The mannequin itself is never rendered.
2. Each frame is rendered orthographically at 800×600 with a four-step toon
   ramp, a dark ink material, a soft contact shadow, and an inverted-hull
   outline that shares the skeleton.
3. `render.mjs` seeks the mixer and screenshots the canvas for both themes:
   dark ink on paper, bone ink on near-black.
4. `build.sh` encodes the PNG sequence to a 640×480 animated WebP per theme and
   writes a still for reduced-motion/paused states.

The output is transparent, so the app's paper and theme colours show through.

## Open mocap donors

Two free sources fill the gaps in the CC0 game pack. Both are downloaded into
`.cache/anim3d/donors/` (gitignored); only the baked WebP ever ships.

- **100STYLE** — CC BY 4.0. The `*_FW` takes for `March`, `HighKnees` and
  `Lunge` are retargeted onto a Quaternius UE mannequin and published as GLB by
  [CodePawl](https://huggingface.co/datasets/codepawl/100style-glb). The donor
  rig shares the target bone names, so the loader only renames the `Head`
  track; `lockRoot` removes the forward travel. Trimmed to a clean cycle.
- **CMU Graphics Lab Motion Capture Database** — free for all uses, with
  citation. Subject 13, trial 29 supplies the bodyweight squat and standing side
  bend. The ASF skeleton is retargeted bone by bone: each target bone aims at
  its source child's world direction, then the target's rest world rotation is
  re-applied. The lowest toe is grounded every frame so deep squats stay
  planted. This path assumes one foot is on the floor; do not use it for
  airborne clips.

The 100STYLE clips were selected after scanning the full takes. `*_ID` files are
standing idles, not repetitions; the usable movement is in the `*_FW` takes.
Names, exact trims and hashes are in `clips.json` and `fetch-donors.sh`.

## Adding an exercise

1. List every action with `node tools/anim3d/render.mjs --list`, or inspect one
   clip's bones with `--debug "Pushup"`.
2. Add an entry to `clips.json`:
   ```json
   { "id": "myExercise", "action": "Clip Name", "yaw": 90, "pitch": 5, "margin": 1.22, "shadow": false }
   ```
   `yaw` 0 faces the figure, 90 is a side view. `startSec`/`endSec` trim the
   clip in seconds; `start`/`end` are the equivalent 0–1 fractions. `still`
   picks the poster frame as a fraction of the trimmed loop.
3. For a donor clip, add `"donor": ".cache/anim3d/donors/Clip.glb"` (or
   `"bvh": "..."` and give the action the `bvh:<name>` prefix).
4. Render a contact sheet to check it:
   ```
   node tools/anim3d/render.mjs --clips myExercise --frames 8 --w 800 --h 600 --out /tmp/check
   tools/anim3d/sheet.sh /tmp/check/myExercise /tmp/check/sheet.png
   ```
5. Run `npm run anim3d`, then add the pattern id to `src/rig/clips.js`
   and to the `CLIPS` list in `public/sw.js` so it is cached for offline use.

Only the *standard* variant of a pattern should get a clip. `src/rig/clips.js`
already refuses exercises with `anim.variant`, so a wall push-up keeps its 2D
rig rather than pretending to be a floor push-up.

## Coverage (November 2026)

| Pattern | Source | Clip | Notes |
|---|---|---|---|
| `pushup` | Mesh2Motion | Pushup | full rep, 1.54 s |
| `jumpingJack` | Mesh2Motion | Jumping Jacks | full rep with a small jump, 1.25 s |
| `jog` | Mesh2Motion | Run_Anime | one stride, 0.75 s |
| `shadowBox` | Mesh2Motion | Fighting Left Jab | jab and reset, 0.92 s |
| `squat` | CMU 13_29 | 31.7–34.8 s | deep bodyweight squat, 3.1 s |
| `lunge` | 100STYLE Lunge_FW | 4.2–6.7 s | walking lunge, 2.5 s |
| `march` | 100STYLE March_FW | 5.0–6.1 s | march in place, 1.1 s |
| `highKnees` | 100STYLE HighKnees_FW | 44.0–45.5 s | high-knee march, 1.5 s |
| `sideBend` | CMU 13_29 | 16.0–20.25 s | both sides, 4.25 s |

That is 15 of 125 exercises (nine patterns); 63 of 72 patterns still use the
SVG rig. The open sources have no gym-specific long tail — plank, glute bridge,
calf raise, band work, curls, rows and the seated/mobility set — so those need
self-capture or a commissioned, openly licensed pack. Mixamo is not an option:
its licence does not allow redistributing the motion in an open-source app.

## Licences and credits

- Base rig and clips: **CC0-1.0**, Mesh2Motion's human animation pack (a retarget
  of the Quaternius Universal Animation Library). See `assets/README.md`.
- Detailed body: **CC0-1.0**, Innerscene's editable human base mesh, built from
  MakeHuman/MPFB public-domain assets. No animation ships in it; the motion is
  the ones above, retargeted by this project's own renderer.
- 100STYLE motion: **CC BY 4.0**, created by [Ian Mason](https://www.ianxmason.com/100style/);
  GLB retarget by [CodePawl](https://huggingface.co/datasets/codepawl/100style-glb);
  mannequin rig by [Quaternius](https://quaternius.com/).
- CMU motion: **CMU Graphics Lab Motion Capture Database**, free for all uses.
  Cite “CMU Graphics Lab Motion Capture Database” and subject 13 when reusing it.
- Renderer: [three.js](https://threejs.org), MIT.

No 100STYLE, CMU or Gym Visual mesh is redistributed by the app; the only
vendored mesh is the CC0 Mesh2Motion rig, and the pipeline outputs otherwise
only the project's own WebP renders. Changes to donor motion: trimmed to short
loops, forward travel removed for the 100STYLE clips, retargeted onto the
Quaternius rig, and re-rendered with this project's camera, material and encode.

## Size

Animated WebP keeps alpha and works in every current browser, but alpha is
expensive: a 640×480 loop runs from about 130 KB to 1.3 MB. For nine exercises ×
two themes the folder is about 8.5 MB; the two-sided side bend is the outlier
because it is a 4.25 s loop. If coverage grows to dozens of clips, revisit the
container: VP9 WebM with alpha is ~6× smaller (54 KB for the same push-up) but
Safari's alpha support is unreliable; baked-background MP4 is small but cannot
follow both themes without a second render and blend-mode tricks.
