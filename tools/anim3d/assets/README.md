# Anim3D assets

## Vendored

`human-addon-animations.glb` — Mesh2Motion's human animation pack (a retarget of
the Quaternius Universal Animation Library), **CC0-1.0**, vendored unchanged from
`AssiamahS/opengym3d` (`motions/cc0/mesh2motion/`, commit `2d3d1ff`, 2026-09-04),
which in turn takes it from
[`Mesh2Motion/mesh2motion-app`](https://github.com/Mesh2Motion/mesh2motion-app)
(`static/animations`).

- Licence: CC0-1.0 (public domain dedication) — commercial use, modification and
  redistribution allowed. Keep this note for provenance, not obligation.
- sha256: `a0d64d555e0d492026b72d58bf8e16c5e86779295f9093e376dcc001915c2c95`
- Rig: UE mannequin, 68 bones, one skinned mesh (13,757 triangles), 75 clips.
- Clips we use: `Pushup`, `Jumping Jacks`, `Run_Anime`, `Fighting Left Jab`.

## Donors (not vendored)

The open mocap donors live in `.cache/anim3d/donors/` and are fetched by
`tools/anim3d/fetch-donors.sh`. They are deliberately gitignored: the app only
ships the project's own WebP renders, never the donor meshes or their textures.

- `March_FW.glb`, `HighKnees_FW.glb`, `Lunge_FW.glb` — **100STYLE**, CC BY 4.0.
  Motion by [Ian Mason](https://www.ianxmason.com/100style/), GLB retarget by
  [CodePawl](https://huggingface.co/datasets/codepawl/100style-glb), character
  rig by [Quaternius](https://quaternius.com/). Used for `march`, `highKnees`
  and `lunge`.
- `13_29.bvh` — **CMU Graphics Lab Motion Capture Database**, subject 13, trial
  29, free for all uses with citation. Used for `squat` and `sideBend`.

Nothing in this folder comes from Gym visual or openGym. Only the rig and the
motion are third-party; the rendering, camera, lighting and encode are ours.
