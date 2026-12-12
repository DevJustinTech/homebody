// Headless renderer for the 3D exercise clips.
//
// The page exposes window.anim3d, which tools/anim3d/render.mjs drives frame by
// frame through a headless Chromium (Brave). Nothing here ships to the app: it
// only bakes WebP loops from the CC0 rig and the open mocap donors.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const params = new URLSearchParams(location.search)
const W = Number(params.get('w') || 800)
const H = Number(params.get('h') || 600)
const donorPath = params.get('donor')
const bvhPath = params.get('bvh')
const extras = (() => {
  try {
    return JSON.parse(params.get('extras') || '[]')
  } catch {
    return []
  }
})()

// CMU's ASF skeleton uses different bone names and axes from the Quaternius
// rig, so BVH clips are retargeted bone by bone (see retargetBvh).
const BONE_MAP = {
  pelvis: 'Hips',
  spine_01: 'LowerBack',
  spine_02: 'Spine',
  spine_03: 'Spine1',
  neck_01: 'Neck1',
  head: 'Head',
  clavicle_l: 'LeftShoulder',
  upperarm_l: 'LeftArm',
  lowerarm_l: 'LeftForeArm',
  hand_l: 'LeftHand',
  thigh_l: 'LeftUpLeg',
  calf_l: 'LeftLeg',
  foot_l: 'LeftFoot',
  ball_l: 'LeftToeBase',
  clavicle_r: 'RightShoulder',
  upperarm_r: 'RightArm',
  lowerarm_r: 'RightForeArm',
  hand_r: 'RightHand',
  thigh_r: 'RightUpLeg',
  calf_r: 'RightLeg',
  foot_r: 'RightFoot',
  ball_r: 'RightToeBase',
}

const servePath = path => (path.startsWith('/') || path.startsWith('http') ? path : '/' + path)

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
})
renderer.setPixelRatio(1)
renderer.setSize(W, H)
renderer.setClearColor(0x000000, 0)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.NoToneMapping
renderer.shadowMap.enabled = false
document.body.appendChild(renderer.domElement)

const scene = new THREE.Scene()
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, 80)

// Flat, soft studio light. The figure is a single ink-coloured mesh; all form
// comes from shading, so the key sits high and slightly camera-left.
const hemi = new THREE.HemisphereLight(0xffffff, 0x8e8a7e, 1.15)
scene.add(hemi)

const key = new THREE.DirectionalLight(0xffffff, 2.1)
key.position.set(-3.5, 6, 4.5)
scene.add(key)

const fill = new THREE.DirectionalLight(0xffffff, 0.75)
fill.position.set(4.5, 2.5, 2.5)
scene.add(fill)

const rim = new THREE.DirectionalLight(0xffffff, 1.35)
rim.position.set(1, 3.5, -6)
scene.add(rim)

const INK = 0x35342e
const PAPER_INK = 0xcfcbbf

// Four-step ramp: the figure reads as ink bands rather than smooth game
// shading, which sits much closer to the app's print aesthetic.
const ramp = new THREE.DataTexture(new Uint8Array([46, 92, 150, 210, 255]), 5, 1, THREE.RedFormat)
ramp.minFilter = THREE.NearestFilter
ramp.magFilter = THREE.NearestFilter
ramp.generateMipmaps = false
ramp.needsUpdate = true

const ink = new THREE.MeshToonMaterial({ color: INK, gradientMap: ramp })

// Inverted hull, drawn with the body's own skeleton. OutlineEffect cannot
// skin (it renders the bind pose), so the offset lives in a cloned material.
const hullMat = ink.clone()
hullMat.side = THREE.BackSide
hullMat.color.set(0x141412)

hullMat.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <project_vertex>',
    [
      'vec4 mvPosition = vec4( transformed, 1.0 );',
      '#ifdef USE_BATCHING',
      '  mvPosition = batchingMatrix * mvPosition;',
      '#endif',
      '#ifdef USE_INSTANCING',
      '  mvPosition = instanceMatrix * mvPosition;',
      '#endif',
      'mvPosition = modelViewMatrix * mvPosition;',
      'gl_Position = projectionMatrix * mvPosition;',
      'vec3 hullNormal = normalize( normalMatrix * objectNormal );',
      'gl_Position.xy += hullNormal.xy * 0.0042 * gl_Position.w;',
    ].join('\n'),
  )
}

let hull = null

function shadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(128, 128, 8, 128, 128, 122)
  grad.addColorStop(0, 'rgba(0,0,0,0.5)')
  grad.addColorStop(0.45, 'rgba(0,0,0,0.3)')
  grad.addColorStop(0.75, 'rgba(0,0,0,0.11)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// A camera-facing sprite keeps the shadow an ellipse at any camera pitch,
// instead of the hard edge-on bar a floor plane gives at 5 degrees.
const shadow = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: shadowTexture(),
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  }),
)
shadow.renderOrder = -1
scene.add(shadow)

let theme = 'light'
let gltf = null
let character = null
let sourceScene = null
let sourceSkeleton = null
let mixer = null
let action = null
let clip = null
let config = []
let current = null
let bounds = null
let skeleton = null
let skinned = null
let clips = []

const V = THREE.Vector3

function clipConfig(id) {
  return config.find(c => c.id === id)
}

function collectBounds(entry, start, end) {
  const samples = 14
  const box = new THREE.Box3()
  const tmp = new THREE.Box3()
  for (let i = 0; i < samples; i++) {
    const t = start + ((end - start) * i) / (samples - 1 || 1)
    mixer.setTime(t)
    scene.updateMatrixWorld(true)
    skeleton.update()
    // Bounds from the posed vertices, not the bones: the rig carries a root
    // bone far below the body that would otherwise shrink every framing.
    skinned.computeBoundingBox()
    tmp.copy(skinned.boundingBox).applyMatrix4(skinned.matrixWorld)
    box.union(tmp)
  }
  const pad = box.getSize(new V()).length() * 0.035 + 0.02
  box.expandByScalar(pad)
  const pts = []
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) pts.push(new V(x, y, z))
  return { box, pts }
}

function frameCamera(entry, box, pts) {
  const center = box.getCenter(new V())
  const yaw = THREE.MathUtils.degToRad(entry.yaw ?? 90)
  const pitch = THREE.MathUtils.degToRad(entry.pitch ?? 6)
  const dir = new V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))

  camera.position.copy(center).addScaledVector(dir, 20)
  camera.up.set(0, 1, 0)
  camera.lookAt(center)
  camera.updateMatrixWorld()
  const inv = camera.matrixWorldInverse

  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  const q = new V()
  for (const p of pts) {
    q.copy(p).applyMatrix4(inv)
    minX = Math.min(minX, q.x)
    maxX = Math.max(maxX, q.x)
    minY = Math.min(minY, q.y)
    maxY = Math.max(maxY, q.y)
  }
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const right = new V().setFromMatrixColumn(camera.matrixWorld, 0)
  const up = new V().setFromMatrixColumn(camera.matrixWorld, 1)
  camera.position.addScaledVector(right, cx).addScaledVector(up, cy)

  const aspect = W / H
  const half = (Math.max(maxY - minY, (maxX - minX) / aspect) / 2) * (entry.margin ?? 1.22)
  camera.left = -half * aspect
  camera.right = half * aspect
  camera.top = half
  camera.bottom = -half
  camera.updateProjectionMatrix()

  // Contact shadow: a soft ellipse under the figure, sized to the motion.
  const size = box.getSize(new V())
  const wide = Math.max(size.x, size.z) * 1.25
  shadow.position.set(center.x, box.min.y + 0.02, center.z)
  shadow.scale.set(wide, wide * 0.17, 1)
}

// Retarget a BVH clip by transferring each source bone's world-space rotation
// change onto the target's rest pose. SkeletonUtils.retargetClip assumes both
// rigs share bone axes; CMU's ASF skeleton does not, so legs come out inverted.
function retargetBvh(bvh, targetMesh, names, { fps = 30, start = 0, end = bvh.clip.duration } = {}) {
  const targetBones = targetMesh.skeleton.bones
  const targetByName = new Map(targetBones.map(b => [b.name, b]))
  const sourceBones = bvh.skeleton.bones
  const sourceByName = new Map(sourceBones.map(b => [b.name, b]))

  targetMesh.skeleton.pose()
  targetMesh.updateMatrixWorld(true)

  const targetRestWorld = new Map()
  for (const b of targetBones) targetRestWorld.set(b.name, b.getWorldQuaternion(new THREE.Quaternion()))

  // The rig's toe joints sit at sole height; use them to keep at least one
  // foot planted after the retarget, which otherwise floats on deep bends.
  const feet = ['ball_l', 'ball_r'].map(n => targetByName.get(n)).filter(Boolean)
  const groundY = Math.min(...feet.map(b => b.getWorldPosition(new THREE.Vector3()).y))

  const sourceRest = new Map()
  const sourceChild = new Map()
  const targetChild = new Map()
  const sourceDir = new Map()
  const targetDir = new Map()
  for (const [to, from] of Object.entries(names)) {
    const sb = sourceByName.get(from)
    const tb = targetByName.get(to)
    if (!sb || !tb) continue
    sourceRest.set(to, sb.getWorldQuaternion(new THREE.Quaternion()))
    const sc = sb.children.find(c => c.isBone)
    const tc = tb.children.find(c => c.isBone)
    if (!sc || !tc) continue
    sourceChild.set(to, sc)
    targetChild.set(to, tc)
    sourceDir.set(to, sc.getWorldPosition(new THREE.Vector3()).sub(sb.getWorldPosition(new THREE.Vector3())).normalize())
    targetDir.set(to, tc.getWorldPosition(new THREE.Vector3()).sub(tb.getWorldPosition(new THREE.Vector3())).normalize())
  }

  const sourceRoot = sourceBones[0]
  const sourceHips = sourceByName.get('Hips')
  const pelvis = targetByName.get('pelvis')
  const pelvisRest = pelvis.position.clone()
  const pelvisParentQ = pelvis.parent.getWorldQuaternion(new THREE.Quaternion())

  const mixer = new THREE.AnimationMixer(sourceRoot)
  mixer.clipAction(bvh.clip).play()
  mixer.setTime(start)
  sourceRoot.updateMatrixWorld(true)
  const hips0 = sourceHips.getWorldPosition(new THREE.Vector3())
  const scale = hips0.y ? pelvisRest.y / hips0.y : 1

  const count = Math.max(1, Math.round((end - start) * fps))
  const times = new Float32Array(count + 1)
  const quats = new Map()
  for (const to of Object.keys(names)) quats.set(to, new Float32Array((count + 1) * 4))
  const pos = new Float32Array((count + 1) * 3)

  const parentName = new Map()
  for (const b of targetBones) parentName.set(b.name, b.parent?.isBone ? b.parent.name : null)

  const v = new THREE.Vector3()
  const va = new THREE.Vector3()
  const vb = new THREE.Vector3()
  const qa = new THREE.Quaternion()
  const qd = new THREE.Quaternion()

  for (let i = 0; i <= count; i++) {
    const t = start + (i / count) * (end - start)
    times[i] = i / fps
    mixer.setTime(t)
    sourceRoot.updateMatrixWorld(true)

    const world = new Map()
    for (const b of targetBones) {
      const to = b.name
      const from = names[to]
      const pn = parentName.get(to)
      const parentQ = pn
        ? world.get(pn)
        : b.parent?.isBone
          ? b.parent.getWorldQuaternion(new THREE.Quaternion())
          : targetMesh.getWorldQuaternion(new THREE.Quaternion())

      if (from && sourceByName.has(from)) {
        const sb = sourceByName.get(from)
        let qw
        if (sourceDir.has(to)) {
          sb.getWorldPosition(va)
          sourceChild.get(to).getWorldPosition(vb)
          vb.sub(va).normalize()
          qw = new THREE.Quaternion().setFromUnitVectors(targetDir.get(to), vb).multiply(targetRestWorld.get(to))
        } else {
          sb.getWorldQuaternion(qa)
          qd.copy(qa).multiply(sourceRest.get(to).clone().invert())
          qw = qd.clone().multiply(targetRestWorld.get(to))
        }
        world.set(to, qw)
        b.quaternion.copy(parentQ.clone().invert().multiply(qw)).normalize()
        quats.get(to).set([b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w], i * 4)
      } else {
        world.set(to, parentQ.clone().multiply(b.quaternion))
      }
    }

    if (sourceHips && pelvis) {
      sourceHips.getWorldPosition(v)
      const lift = (v.y - hips0.y) * scale
      const local = new THREE.Vector3(0, lift, 0).applyQuaternion(pelvisParentQ.clone().invert())
      pelvis.position.copy(pelvisRest).add(local)

      if (feet.length) {
        targetMesh.updateMatrixWorld(true)
        const lowest = Math.min(...feet.map(b => b.getWorldPosition(v).y))
        const drop = groundY - lowest
        if (Number.isFinite(drop)) {
          pelvis.position.add(new THREE.Vector3(0, drop, 0).applyQuaternion(pelvisParentQ.clone().invert()))
        }
      }
      pelvis.position.toArray(pos, i * 3)
    }
  }

  const tracks = []
  for (const [to, values] of quats) {
    if (targetByName.has(to)) tracks.push(new THREE.QuaternionKeyframeTrack(to + '.quaternion', times, values))
  }
  tracks.push(new THREE.VectorKeyframeTrack('pelvis.position', times, pos))
  const out = new THREE.AnimationClip('bvhClip', -1, tracks)
  out.userData.retargeted = true
  return out
}

// Transfer one clip from the animation mannequin onto the detailed body.
// Both rigs share UE-style bone names, so each target bone takes the source
// bone's world-space rotation change and re-applies it on top of its own rest
// pose. The pelvis follows the source pelvis, scaled to the new body height.
function retargetClip(clip, sourceMesh, targetMesh) {
  const sourceBones = new Map(sourceSkeleton.bones.map(b => [b.name, b]))
  const targetBones = targetMesh.skeleton.bones
  const depth = b => {
    let n = 0
    for (let p = b.parent; p; p = p.parent) n++
    return n
  }
  const ordered = [...targetBones].sort((a, b) => depth(a) - depth(b))

  sourceSkeleton.pose()
  sourceScene.updateMatrixWorld(true)
  const sourceRest = new Map()
  const sourceRestPos = new Map()
  for (const b of sourceSkeleton.bones) {
    sourceRest.set(b.name, b.getWorldQuaternion(new THREE.Quaternion()))
    sourceRestPos.set(b.name, b.getWorldPosition(new THREE.Vector3()))
  }

  targetMesh.skeleton.pose()
  targetMesh.updateMatrixWorld(true)
  const targetRest = new Map()
  const targetRestPos = new Map()
  for (const b of targetBones) {
    targetRest.set(b.name, b.getWorldQuaternion(new THREE.Quaternion()))
    targetRestPos.set(b.name, b.getWorldPosition(new THREE.Vector3()))
  }

  const pelvis = targetBones.find(b => b.name === 'pelvis')
  const sourcePelvis = sourceBones.get('pelvis')
  const pelvisRest = pelvis ? pelvis.position.clone() : null
  const pelvisParentQ = pelvis?.parent ? pelvis.parent.getWorldQuaternion(new THREE.Quaternion()) : null
  const scale =
    pelvis && sourcePelvis && sourceRestPos.get('pelvis').y
      ? targetRestPos.get('pelvis').y / sourceRestPos.get('pelvis').y
      : 1

  const fps = 30
  const count = Math.max(1, Math.round(clip.duration * fps))
  const times = new Float32Array(count + 1)
  const quats = new Map(ordered.map(b => [b.name, new Float32Array((count + 1) * 4)]))
  const mapped = new Set()
  const positions = pelvis ? new Float32Array((count + 1) * 3) : null

  const parentName = new Map(targetBones.map(b => [b.name, b.parent?.isBone ? b.parent.name : null]))

  const sourceMixer = new THREE.AnimationMixer(sourceScene)
  const sourceAction = sourceMixer.clipAction(clip)
  sourceAction.play()

  const q = new THREE.Quaternion()
  const qd = new THREE.Quaternion()
  const v = new THREE.Vector3()
  const world = new Map()

  for (let i = 0; i <= count; i++) {
    const t = (i / count) * clip.duration
    times[i] = i / fps
    sourceMixer.setTime(t)
    sourceScene.updateMatrixWorld(true)

    for (const b of ordered) {
      const name = b.name
      const pn = parentName.get(name)
      const parentQ =
        pn && world.has(pn)
          ? world.get(pn)
          : b.parent?.isBone
            ? b.parent.getWorldQuaternion(new THREE.Quaternion())
            : targetMesh.getWorldQuaternion(new THREE.Quaternion())

      const sb = sourceBones.get(name)
      if (sb && sourceRest.has(name)) {
        sb.getWorldQuaternion(q)
        qd.copy(q).multiply(sourceRest.get(name).clone().invert())
        const qw = qd.multiply(targetRest.get(name))
        world.set(name, qw.clone())
        b.quaternion.copy(parentQ.clone().invert().multiply(qw)).normalize()
        quats.get(name).set([b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w], i * 4)
        mapped.add(name)
      } else {
        world.set(name, parentQ.clone().multiply(b.quaternion))
      }
    }

    if (pelvis && sourcePelvis) {
      sourcePelvis.getWorldPosition(v)
      const delta = v.sub(sourceRestPos.get('pelvis')).multiplyScalar(scale)
      const local = delta.applyQuaternion(pelvisParentQ.clone().invert())
      pelvis.position.copy(pelvisRest).add(local)
      pelvis.position.toArray(positions, i * 3)
    }
  }
  sourceAction.stop()
  targetMesh.skeleton.pose()

  const tracks = []
  for (const [name, values] of quats) {
    if (mapped.has(name)) tracks.push(new THREE.QuaternionKeyframeTrack(name + '.quaternion', times, values))
  }
  if (positions) tracks.push(new THREE.VectorKeyframeTrack('pelvis.position', times, positions))
  const out = new THREE.AnimationClip(clip.name, -1, tracks)
  out.userData.retargeted = true
  return out
}

function prepare(id) {
  const entry = clipConfig(id)
  if (!entry) throw new Error(`unknown clip ${id}`)
  const found = clips.find(a => a.name === entry.action)
  if (!found) throw new Error(`no action ${entry.action}`)

  if (action) action.stop()
  clip = found.clone()
  if (entry.lockRoot) {
    const root = clip.tracks.find(t => t.name === 'root.position')
    if (root) {
      for (let i = 0; i < root.values.length; i += 3) {
        root.values[i] = 0
        root.values[i + 2] = 0
      }
    }
  }
  action = mixer.clipAction(clip)
  action.reset()
  action.play()

  const start = entry.startSec ?? (entry.start ?? 0) * clip.duration
  const end = entry.endSec ?? (entry.end ?? 1) * clip.duration
  bounds = collectBounds(entry, start, end)
  frameCamera(entry, bounds.box, bounds.pts)

  current = { ...entry, duration: clip.duration, start, end }
  applyLook()
  return {
    id,
    action: entry.action,
    duration: clip.duration,
    start,
    end,
    frames: Math.max(1, Math.round((end - start) * (entry.fps ?? 30))),
  }
}

function time(t) {
  mixer.setTime(t)
  scene.updateMatrixWorld(true)
  renderer.render(scene, camera)
  return true
}

function applyLook() {
  const dark = theme === 'dark'
  ink.color.set(dark ? PAPER_INK : INK)
  if (hullMat) hullMat.color.set(dark ? 0xefebe0 : 0x141412)
  shadow.visible = !dark && current?.shadow !== false
}

function setTheme(next) {
  theme = next
  applyLook()
  renderer.render(scene, camera)
}

async function init() {
  const cfg = await fetch('/tools/anim3d/clips.json').then(r => r.json())
  config = cfg.clips
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  gltf = await loader.loadAsync('/' + cfg.glb)
  sourceScene = gltf.scene
  gltf.scene.traverse(obj => {
    if (obj.isSkinnedMesh) sourceSkeleton = obj.skeleton
  })
  if (!sourceSkeleton) throw new Error('no skinned mesh in glb')

  // The detailed body is what gets rendered. The animation mannequin stays in
  // the graph, hidden, only as the source the clips are retargeted from.
  character = await loader.loadAsync('/' + cfg.character)
  scene.add(character.scene)
  character.scene.traverse(obj => {
    if (obj.isSkinnedMesh) {
      skeleton = obj.skeleton
      skinned = obj
      obj.material = ink
      obj.frustumCulled = false
    }
  })
  if (!skeleton) throw new Error('no skinned mesh in the character')
  gltf.scene.visible = false
  scene.add(gltf.scene)

  clips = [...gltf.animations]

  for (const extra of extras) {
    if (extra.kind === 'glb') {
      const donor = await loader.loadAsync(servePath(extra.path))
      clips.push(...donor.animations)
    } else if (extra.kind === 'bvh') {
      const bvh = await new BVHLoader().loadAsync(servePath(extra.path))
      const retargeted = retargetBvh(bvh, skinned, BONE_MAP, { fps: 30 })
      retargeted.name = extra.name || 'bvhClip'
      clips.push(retargeted)
    }
  }

  if (donorPath) {
    const donor = await loader.loadAsync(servePath(donorPath))
    clips.push(...donor.animations)
  }

  if (bvhPath) {
    const bvh = await new BVHLoader().loadAsync(servePath(bvhPath))
    clips.push(retargetBvh(bvh, skinned, BONE_MAP, { fps: 30 }))
  }

  // Some 100STYLE exports capitalise the head bone only; our rig is lowercase.
  for (const c of clips) {
    for (const track of c.tracks) track.name = track.name.replace(/^Head\./, 'head.')
  }

  // Everything that still lives on the animation mannequin is transferred to
  // the detailed body; BVH clips were solved on it already.
  clips = clips.map(c => (c.userData?.retargeted ? c : retargetClip(c, gltf.scene, skinned)))

  hull = skinned.clone()
  hull.material = hullMat
  hull.frustumCulled = false
  skinned.parent.add(hull)

  mixer = new THREE.AnimationMixer(character.scene)
  setTheme('light')
  renderer.render(scene, camera)

  window.anim3d = {
    ready: true,
    width: W,
    height: H,
    list: () => clips.map(a => ({ name: a.name, duration: a.duration, tracks: a.tracks.length })),
    prepare,
    time,
    setTheme,
    current: () => current,
    scan: (name, fps = 2) => {
      const found = clips.find(a => a.name === name)
      if (!found) throw new Error(`no action ${name}`)
      if (action) action.stop()
      const scanAction = mixer.clipAction(found)
      scanAction.reset().play()
      const names = ['root', 'pelvis', 'head', 'calf_l', 'calf_r', 'ball_l', 'ball_r', 'hand_l', 'hand_r']
      const bones = {}
      for (const n of names) bones[n] = skeleton.bones.find(b => b.name === n)
      const rows = []
      const count = Math.floor(found.duration * fps)
      for (let i = 0; i <= count; i++) {
        const t = Math.min(i / fps, found.duration)
        mixer.setTime(t)
        scene.updateMatrixWorld(true)
        skeleton.update()
        const row = { t: +t.toFixed(3) }
        for (const n of names) {
          const b = bones[n]
          row[n] = b ? b.getWorldPosition(new V()).toArray().map(v => +v.toFixed(3)) : null
        }
        rows.push(row)
      }
      scanAction.stop()
      return rows
    },
    probe: (id, times) => {
      prepare(id)
      const names = ['root', 'pelvis', 'head', 'ball_l']
      const rows = []
      for (const t of times) {
        mixer.setTime(t)
        scene.updateMatrixWorld(true)
        skeleton.update()
        skinned.computeBoundingBox()
        const b = skinned.boundingBox
        const row = { t, w: +(b.max.x - b.min.x).toFixed(3), h: +(b.max.y - b.min.y).toFixed(3), minY: +b.min.y.toFixed(3), maxY: +b.max.y.toFixed(3) }
        for (const n of names) {
          const b = skeleton.bones.find(x => x.name === n)
          if (b) row[n] = b.getWorldPosition(new V()).toArray().map(v => +v.toFixed(3))
        }
        rows.push(row)
      }
      return rows
    },
    debug: name => {
      const found = clips.find(a => a.name === name)
      mixer.setTime(0)
      scene.updateMatrixWorld(true)
      skeleton.update()
      skinned.computeBoundingBox()
      const box = skinned.boundingBox.clone().applyMatrix4(skinned.matrixWorld)
      return {
        clip: found && {
          name: found.name,
          duration: found.duration,
          tracks: found.tracks.length,
          keyframes: found.tracks[0]?.times.length,
        },
        box: { min: box.min.toArray(), max: box.max.toArray() },
        camera: { left: camera.left, right: camera.right, top: camera.top, bottom: camera.bottom },
        bones: skeleton.bones.slice(0, 8).map(b => ({ name: b.name, y: +b.getWorldPosition(new V()).y.toFixed(3) })),
      }
    },
  }
}

init().catch(err => {
  window.anim3d = { ready: false, error: String(err && (err.stack || err.message || err)) }
})
