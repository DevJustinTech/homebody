# homebody

**Strong where you are.**

A free, local-first training library for the room you already have. No gym, no equipment shopping, no account, no audience. Just a floor, a wall, a chair, and a plan.

homebody is an original project: every exercise and program here was written for this app, and every animation is either hand-drawn on its SVG rig or rendered from openly licensed mocap (CC0, or CC BY with credit). It is not a fork of openGym, does not use openGym's media, and is not affiliated with it. openGym was the inspiration — proof that a generous, well-organised exercise catalogue can be a public good. homebody takes that idea and points it at the smallest possible gym: home.

## What is inside

- **125 exercises** across warm-up, strength, core, cardio, mobility and balance.
- **72 hand-authored movement animations** drawn with a small SVG body rig, plus **baked 3D demonstrations** for nine base movements (CC0 and CC BY mocap, rendered at build time — no copied media).
- **14 programs / 63 guided sessions**, from a four-session First Steps introduction to focused upper-body, lower-body, core, mobility, desk, quiet-apartment and travel plans, plus Focus Days at three levels - Foundations, the standard rotation and Advanced - each giving one body part the whole room.
- **6 quick sessions** of ten minutes or less for days when a program is too much to think about.
- **A weekly plan and routine builder** — save reusable sessions, give them weekdays, and start the day without deciding what to do.
- **A session finder** — answer three questions about time, energy and equipment, and get a shortlist from your routines, the quick sessions and the guided programs.
- **Printable session sheets** — send a routine or program session to paper with its prescription, cues, set checkboxes, last-time numbers and room to write. No account, no export service.
- **Custom exercises** — add your own movement with focus, equipment, target, cues and easier/harder notes. It works everywhere a built-in exercise does, with a neutral figure instead of a borrowed animation.
- **A guided player** with work and rest timers, sets, pause, skip, +10 seconds, keyboard controls, optional sound cues, and per-set reps or added load.
- **A training log that stays useful**: per-exercise history, personal bests, next-set suggestions, a front/back muscle map, a twenty-week heatmap, muscle balance and bodyweight with an optional goal line.
- **Programs that remember where you were** — the next unfinished session is derived from your logs and offered on Home, Programs and the program page.
- **Your week, your units** — choose the day your week starts and show weight in kilograms or pounds. Storage stays in kilograms either way.
- **Progress without scoring**: sessions finished, minutes moved, a simple streak and saved exercises.
- **Your data, in and out**: one JSON export/import, stored locally.
- **Works offline** once installed as a PWA. Your data never leaves the device.
- **No tracking, no accounts, no ads, no upload.**

## Design principles

1. **The room you have is enough.** The default answer is bodyweight. Equipment appears only where it genuinely changes the movement, and it is almost always something already in a home.
2. **Show the movement.** A still illustration cannot explain a hip hinge. The animations are built from joint angles so the shape of the movement reads at a glance.
3. **Local by default.** There is no backend. Progress lives in `localStorage` and can be exported or cleared in Settings.
4. **Calm, not shouty.** No streak guilt, no leaderboards, no before-and-after promises. Rest is part of the plan.
5. **Open by design.** The code and animations are here to be read, changed and shared.

## Getting started

Requires Node.js 20.19+ (or 22.12+).

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

```bash
npm run build     # production build in dist/
npm run preview   # serve the production build locally
npm run check     # validate the exercise, program and animation data
npm run lint      # oxlint
npm run anim3d    # rebuild the 3D clips (needs ffmpeg and Brave)
```

The service worker is registered only in a production build, so use `npm run preview` (or a static host) to test offline behaviour and installation. Serve the build from the site root.

## Using the app

- **Library** — search by name, body part, equipment, level, impact, space or quietness, or tap a muscle on the front/back body map. Filters combine and collapse on phones so results stay near the search field. **New exercise** opens the custom exercise form.
- **Exercise detail** — setup, movement, breathing, cues, common mistakes, easier and harder variations, the animated figure, a muscle map, your set history and a shortcut to add it to a routine. After you have logged the movement, **Next time** suggests a target from the last set. Custom exercises can be edited or deleted here.
- **Plan** — build reusable routines with sets, targets and rest; give each weekday a routine; see today's session, the next one and the week's finished work. The routine editor shows the last set and a suggested next target where there is history. **Save & print** saves the current edits and opens the sheet.
- **Programs** — structured plans with a session list and total time. A started program shows the next unfinished session, marks finished sessions and offers a direct continue button. Each session opens in the player; **Sheet** opens the same session on paper.
- **Quick sessions** — short plans of ten minutes or less on the home page, for mornings, desk breaks, quiet floors and travel.
- **Find a session** — choose how much time and energy you have and what equipment is already in the room. The shortlist is ranked from your routines, the quick sessions and guided program sessions, and marks the next session of a program you have started.
- **Session sheet** — a print-first page with the session prescription, setup and movement cues, easier/harder notes, a checkbox per set, the last logged set in your units, load and notes lines, and space to write afterwards. Use the browser's print dialog to save it as a PDF; the app hides its own navigation and controls on paper.
- **Player** — the timer starts automatically. Log the reps or load you actually did, or leave the target in place; when there is history, the editable reps and load fields start from the suggestion. Space pauses, `→` skips a set, `←` goes back. `+10s` adds time. Ending early asks first and does not log a partial session.
- **Progress** — finished sessions, minutes, streak, this week's chart, a twenty-week heatmap, muscle balance, bodyweight with an optional goal line, personal bests and a removable history. Saved exercises live here too.
- **Settings** — light/dark/system theme, sound cues, reduce-animation, week start, kilograms or pounds, your name, JSON export/import, clear history, and install help.
- **Install** — in a supported browser, use the install option in the address bar or share menu. The app then opens standalone and works offline.

## Project structure

```text
src/
  data/
    exercises.js     125 exercises and their cues, timings and filters
    muscles.js       focus labels mapped to weighted muscle credits
    programs.js      14 programs, 63 sessions, duration helpers
    quick.js         6 ten-minute sessions
  rig/
    geometry.js      body proportions, two-bone IK, pose interpolation, viewBox fitting
    patterns.js      72 named movement patterns and their keyframes
    Figure.jsx       SVG renderer (body, props, ground)
    ExerciseFigure.jsx  animation loop, in-view handling, reduced-motion freeze
    ClipFigure.jsx    animated-WebP renderer for the baked 3D clips
    clips.js          which exercises have a 3D clip
  lib/
    router.jsx       tiny hash router
    store.js         localStorage state, routines, week plan, logs, bodyweight
    stats.js         week, heatmap, muscle, history and suggestion helpers
    finder.js        session candidates and the time/energy/equipment ranking
    customExercises.js  defaults, normalisation and validation for custom movements
    units.js         the only place kilograms and pounds are converted
    sound.js         synthesised cues (no audio files)
    motion.js        motion preference context
  components/        nav, exercise card, program card, body map, custom figure
  views/             home, plan, routine editor, finder, library, custom editor, detail, programs, player, progress, settings, session sheet
  dev/Gallery.jsx    animation study, not part of the production routes
public/
  manifest.webmanifest, sw.js, icons
  anim3d/clips/      baked 3D loops and stills, one per theme
tools/
  anim3d/            render pipeline for those clips (see its README)
```

## Adding an exercise

Exercises are plain objects created with the `ex()` helper in `src/data/exercises.js`:

```js
ex('step-up', 'Step-up', 'stepUp', {
  category: 'Strength',
  focus: ['Quads', 'Glutes'],
  level: 1,
  impact: 'low',
  space: 'small',
  quiet: true,
  equipment: ['chair'],
  reps: '10 each side',
  work: 40,
  rest: 15,
  sets: 2,
  setup: 'Stand facing a stable chair or step.',
  move: 'Place one foot on the step and drive through the whole foot to stand tall.',
  breathe: 'Exhale as you stand; inhale as you lower.',
  cues: ['Keep the knee tracking over the toes', 'Stand tall at the top'],
  avoid: 'Do not push off the back foot.',
  easier: 'Use a lower step.',
  harder: 'Hold a backpack.',
})
```

`pattern` is the camelCase key of an animation in `src/rig/patterns.js` (the example uses `stepUp`). If the pattern does not exist yet, add it there and include it in the `patterns` object. Every exercise needs setup, move, breathe, cues, easier and harder text. `avoid` is optional and is shown on the detail page when present.

Programs live in `src/data/programs.js` and reference exercise IDs:

```js
s('basics', 'The basics', 'Full body', [
  { id: 'march-in-place', sets: 2 },
  { id: 'bodyweight-squat', sets: 2 },
])
```

Run `npm run check` to validate exercise IDs, animation patterns, program references and required text, then `npm run lint` and `npm run build` before opening a pull request.

## Privacy

Everything is stored under one `localStorage` key: `homebody.v2`. It contains settings, profile name, favourites, recent exercises, routines, the weekday plan, workout logs with per-set entries, bodyweight entries, an optional bodyweight goal and custom exercises. A `homebody.v1` store from an older build is migrated on first load. There is no server, no analytics and no third-party request at runtime. Fonts and icons are bundled. Export or import the whole store as JSON, or clear the workout history, in **Settings → Your data**.

## Accessibility

- Animation freezes when the system asks for reduced motion, or when **Reduce animation** is on in Settings.
- The player is keyboard-operable and announces timer phase changes.
- Text and controls use high-contrast ink/paper pairs in both themes. All main routes report no axe-core WCAG 2.1/2.2 AA violations at phone width.
- Touch targets and the mobile player are sized for one-handed use.

## Credits

- Inspired by [openGym](https://github.com/DuarteSantos8/openGym). No openGym code, catalogue data or exercise media is used here. openGym's exercise media is licensed only for openGym and is deliberately not copied into this project.
- Typefaces: [Newsreader](https://github.com/productiontype/newsreader) and [Karla](https://github.com/jonpinhorn/karla), both under the SIL Open Font License.
- Icons: [Phosphor Icons](https://phosphoricons.com), MIT.
- 3D motion: [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app) human animation pack (a retarget of the Quaternius Universal Animation Library), CC0-1.0. Squat and side bend from the [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu/) (free for all uses with citation). March, high knees and lunge from [100STYLE](https://www.ianxmason.com/100style/) by Ian Mason, CC BY 4.0; GLB retarget by [CodePawl](https://huggingface.co/datasets/codepawl/100style-glb), rig by [Quaternius](https://quaternius.com/). Rendered with [three.js](https://threejs.org), MIT, at build time; see `tools/anim3d/`.
- Built with [React](https://react.dev) and [Vite](https://vite.dev).

## License

Copyright (C) 2026 homebody contributors.

This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General Public License as published by the Free Software Foundation, version 3 of the License.

This program is distributed in the hope that it will be useful, but **without any warranty**; without even the implied warranty of merchantability or fitness for a particular purpose. See the [GNU Affero General Public License](LICENSE) for more details.

If you run a modified version of homebody as a network service, the AGPL requires you to offer its source to the people using it.
