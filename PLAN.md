# homebody plan

A working roadmap for the next few versions. homebody is deliberately a small, local-first app: every addition should keep it usable in a living room and cheap to host.

## North star

A complete, free home-training library for people who do not have a gym. The animation shows the movement, the writing keeps it safe, and the app stays useful offline with no account and no audience.

## Shipped in 0.1.0

- [x] 125 exercises across warm-up, strength, core, cardio, mobility and balance.
- [x] 72 original SVG movement patterns with a bendable-torso rig and household props.
- [x] 14 programs / 63 sessions and 6 quick sessions of ten minutes or less, including three levels of body-part Focus Days rotations.
- [x] Library search and filters for body part, equipment, level, impact, space and quietness.
- [x] Guided player with work/rest timers, sets, pause, skip, +10s, keyboard controls, sound cues, wake lock and no-partial-log exit.
- [x] Local progress, streak, week chart, history, favourites and JSON export.
- [x] Light/dark themes, reduced-motion support and a mobile-first layout.
- [x] PWA manifest, icons, offline service worker and install support.
- [x] Data integrity check (`npm run check`), README and AGPL-3.0 license.

## Shipped since 0.1.0 — the training loop

- [x] Reusable routines with sets, targets, rest and ordering, saved on this device.
- [x] A weekday plan that shows today's session, the next one and the week's progress.
- [x] Per-set logging in the player: actual reps, timed sets and added load.
- [x] Per-exercise history, last-time target hints and personal bests.
- [x] A front/back body map built from the existing focus labels, used in the library filter, routine preview, exercise detail and progress.
- [x] Twenty-week activity heatmap, muscle balance and bodyweight tracking with an optional goal line.
- [x] JSON import to match the existing export, with migration from the v1 store.
- [x] A Plan entry in the navigation and a today panel on Home.
- [x] A session finder that ranks routines, quick sessions and program sessions by available time, energy and equipment.
- [x] Home leads with today's session for returning users; the full introduction stays for first-time visitors.
- [x] Library filters collapse on phones and sit beside the muscle map on wide screens, keeping results near the search field.
- [x] A WCAG 2.1/2.2 AA pass across every route, including phone-width axe-core checks, with corrected contrast tokens and control labels.

## Next

### 0.2 — deepen the library

- [ ] Grow the library toward 200 exercises, prioritising gaps rather than variations of what is already covered.
- [x] Add common-mistake (`avoid`) notes to every exercise where one is genuinely useful.
- [x] Bake 3D demonstrations for the four base movements the CC0 pack covers (push-up, jumping jacks, jog, shadow boxing), with the render pipeline in `tools/anim3d/`.
- [x] Broaden 3D coverage with open mocap: squat and side bend from CMU, plus march, high knees and lunge from 100STYLE (CC BY 4.0). The SVG rig stays the fallback for every other pattern.
- [ ] Add a few seated, pregnancy-friendly and low-mobility options with clear caveats.
- [ ] Review every timing and cue with a second pass for safety and clarity.
- [x] Add a simple body-map filter (front/back, tap a region) on top of the existing focus filter.

### 0.3 — better guidance

- [x] Add custom exercises, with a short form for name, focus, equipment and target, and make them work everywhere an exercise does.
- [x] Let a routine remember the last load and suggest a target for the next set. Suggestions are advisory and never overwrite the saved target.
- [x] Let a program remember the next unfinished session on this device, derived from the log rather than a separate cursor.
- [x] Make week start and bodyweight units configurable. Weight is stored in kilograms and converted only for display.
- [ ] Add an optional rest-day suggestion between program sessions.
- [x] Add a "what should I do today?" entry point based on time, energy and equipment. The finder ranks routines, quick sessions and program sessions, and never auto-starts one.
- [x] Add print/PDF-friendly session sheets for people who prefer paper. Routines and program sessions open on a print-first sheet with cues, set checkboxes, last-time numbers and a notes area; the routine editor's **Save & print** saves before opening it.
- [x] Make the finish screen report only personal bests that beat a previous mark, move focus to the result, and give route changes and the end-session dialog proper focus handling.

### 0.4 — sharing and reach

- [ ] Add a shareable session summary image, generated locally with no upload.
- [ ] Add translations, starting with a small set of UI strings and keeping exercise text in the source language until reviewed.
- [ ] Document a root static-host deployment and a subpath build for GitHub Pages.
- [ ] Add a short in-app "How to use this" page for first-time visitors.

## Known gaps

- 125 exercises is a strong start, not openGym-scale catalogue coverage. Expand with care; do not pad the list with near-duplicates.
- Custom exercises have no animation by design. They use a neutral figure and rely on the written cues.
- Next-load suggestions are a simple progression rule, not a periodised plan. They are hidden until there is a logged set to work from.
- The session finder is a transparent rule-based shortlist, not an adaptive coach. It filters by time and equipment, scores energy softly, and leaves the choice with the person.
- The library renders every match at once. At 125 exercises this stays manageable; a larger catalogue will need paging or virtualization.
- The bodyweight chart shows the latest twelve entries, not a smoothed trend. The goal is a single optional weight, not a rate or a deadline.
- The service worker precaches the shell, fonts and every still frame, caches moving clips the first time they are viewed, and hands the first page's hashed assets to the worker after it takes control. Bump the cache name only when stale files must be evicted.
- `npm run lint` still reports dev-only fast-refresh warnings and two intentional player state-sync effects. Build and data checks pass.
- There is no automated browser test suite in the repository yet; the player, planner and PWA have been checked with Puppeteer manually.
- The 3D lane covers 15 of 125 exercises (nine patterns). Animated WebP keeps transparency but costs 130 KB–1.3 MB per loop per theme; the format needs revisiting before coverage grows.

## Guardrails

- Original animations only, or openly licensed mocap (CC0, or CC BY with attribution) rendered by this project's own pipeline. Do not copy openGym media or any other licensed exercise footage.
- No backend, no analytics, no accounts and no third-party runtime requests.
- Every exercise needs setup, movement, breathing, cues, easier and harder text. `avoid` is optional but encouraged.
- Keep the app fully usable offline and on a small phone.
- Prefer plain, readable code and plain data over clever abstractions.
- New exercises and programs must pass `npm run check`.
- Keep the AGPL-3.0 license and credit the people whose typefaces and icons are bundled.

## How to help

Pick one unchecked item, open a small pull request, and include the exact commands you ran. If a cue could be clearer or safer, improving the words is as valuable as adding another exercise.
