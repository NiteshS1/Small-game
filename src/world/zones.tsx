import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getState, useGame } from '../store'
import { ISLANDS, LANTERN_COLORS, LANTERN_SLOTS, SIGNS, SPOTS, at, coastRadius, isClear, seeded, type IslandId } from './layout'
import {
  Bench,
  COL,
  CherryTree,
  Crystal,
  FloatingEnvelope,
  FlowerField,
  LampPost,
  Mailbox,
  Petals,
  PineTree,
  Rock,
  Signpost,
  StoneLantern,
  Sunflower,
  Well,
} from './props'
import { Bunny, Cat, Duck, Fox, Frog, MomBunny, Npc, Owl, Parrot, Penguin, Raccoon } from './animals'

type V3 = [number, number, number]
const v = (p: { x: number; z: number }, y = 0): V3 => [p.x, y, p.z]

function scatterFlowers(id: IslandId, count: number, colors?: string[]) {
  const isl = ISLANDS[id]
  const r = seeded(isl.seed * 77)
  const out: { x: number; z: number; s: number; c?: string }[] = []
  let guard = 0
  while (out.length < count && guard++ < count * 20) {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * coastRadius(isl, a) * 0.9
    const x = isl.x + Math.cos(a) * d
    const z = isl.z + Math.sin(a) * d
    if (!isClear(x, z, 0.45)) continue
    out.push({ x, z, s: 0.05 + r() * 0.05, c: colors ? colors[Math.floor(r() * colors.length)] : undefined })
  }
  return out
}

// ------------------------------------------------------------------ water

const waterVertex = /* glsl */ `
  varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`
const waterFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  varying vec2 vUv;
  #include <fog_pars_fragment>
  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p) * 2.0;
    vec3 col = mix(uDeep, uShallow, smoothstep(0.3, 1.0, r));
    float rip = sin(r * 26.0 - uTime * 1.6) * 0.5 + 0.5;
    rip *= sin(atan(p.y, p.x) * 7.0 + uTime * 0.4) * 0.5 + 0.5;
    col += vec3(0.9, 0.8, 1.0) * pow(rip, 6.0) * 0.18;
    float path = smoothstep(0.12, 0.0, abs(p.x + p.y * 0.35 + 0.05)) * smoothstep(0.95, 0.2, r);
    path *= 0.6 + 0.4 * sin(p.y * 60.0 + uTime * 2.0);
    col += vec3(1.0, 0.92, 0.8) * path * 0.5;
    col = mix(col, vec3(1.0, 0.96, 0.98), smoothstep(0.9, 1.0, r) * 0.8);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

function Water({ center, radius, deep = '#28386f', shallow = '#73c7e6' }: { center: { x: number; z: number }; radius: number; deep?: string; shallow?: string }) {
  const mat = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(
    () =>
      THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        { uTime: { value: 0 }, uDeep: { value: new THREE.Color(deep) }, uShallow: { value: new THREE.Color(shallow) } },
      ]),
    [deep, shallow],
  )
  useFrame((_, dt) => {
    if (mat.current) mat.current.uniforms.uTime.value += dt
  })
  const stones = useMemo(() => {
    const r = seeded(radius * 10)
    const n = Math.round(radius * 6)
    return Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2 + r() * 0.1, s: 0.18 + r() * 0.18 }))
  }, [radius])
  return (
    <group>
      <mesh position={[center.x, 0.02, center.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius + 0.15, 48]} />
        <shaderMaterial ref={mat} vertexShader={waterVertex} fragmentShader={waterFragment} uniforms={uniforms} fog />
      </mesh>
      {stones.map(({ a, s }, i) => (
        <mesh key={i} position={[center.x + Math.cos(a) * (radius + 0.25), s * 0.4, center.z + Math.sin(a) * (radius + 0.25)]} castShadow>
          <dodecahedronGeometry args={[s, 0]} />
          <meshStandardMaterial color={COL.stone} flatShading />
        </mesh>
      ))}
    </group>
  )
}

// =================================================================== HOME

export function Hub() {
  const flowers = useMemo(() => scatterFlowers('hub', 120), [])
  return (
    <group>
      <Npc id="pip" position={SPOTS.pip} yaw={-0.4}>
        <Fox />
      </Npc>
      <Npc id="mitthu" position={SPOTS.mitthu} yaw={0.4} markerY={2.35}>
        <Parrot />
      </Npc>
      <Mailbox position={v(SPOTS.mailbox)} rotation={[0, -0.6, 0]} />
      <Well position={v(SPOTS.well)} />
      <Bench position={v(SPOTS.hubBench)} rotation={[0, -1.4, 0]} />
      <LampPost position={v(at('hub', 2.4, -4.6))} />
      <LampPost position={v(at('hub', -2.8, 4.0))} />
      <PineTree position={v(at('hub', -5.6, -3.4))} scale={1.1} />
      <PineTree position={v(at('hub', 5.8, 2.0))} scale={0.9} tint={1} />
      <CherryTree position={v(at('hub', -1.6, -5.4))} scale={0.8} />
      <Rock position={v(at('hub', 4.4, 5.0), 0.15)} scale={0.8} />
      {SIGNS.map((s) => (
        <Signpost key={s.to} position={[s.x, 0, s.z]} rotation={[0, s.yaw + Math.PI, 0]} />
      ))}
      <FlowerField spots={flowers} />
    </group>
  )
}

// =================================================================== BLOSSOM GROVE

function Bush({ index }: { index: number }) {
  const ref = useRef<THREE.Group>(null)
  const wiggle = useRef(0)
  const prev = useRef(false)
  const p = SPOTS.bushes[index]
  const blobs = useMemo(() => {
    const r = seeded(index + 3)
    return Array.from({ length: 4 }, (_, i) => ({
      p: [(r() - 0.5) * 0.6, 0.35 + r() * 0.2, (r() - 0.5) * 0.5] as V3,
      r: 0.35 + r() * 0.15 + (i === 0 ? 0.1 : 0),
    }))
  }, [index])
  useFrame((_, dt) => {
    const found = getState().bunniesFound.includes(index)
    if (found && !prev.current) wiggle.current = 1
    prev.current = found
    // also wiggle when she pokes a decoy bush
    if (getState().toast && getState().nearby?.id === `bush-${index}`) wiggle.current = Math.max(wiggle.current, 0.6)
    wiggle.current = Math.max(0, wiggle.current - dt * 1.5)
    if (ref.current) ref.current.rotation.z = Math.sin(wiggle.current * 30) * 0.12 * wiggle.current
  })
  return (
    <group ref={ref} position={v(p)}>
      {blobs.map((b, i) => (
        <mesh key={i} position={b.p} castShadow>
          <icosahedronGeometry args={[b.r, 1]} />
          <meshStandardMaterial color={i % 2 ? COL.leaf : COL.leafDark} flatShading />
        </mesh>
      ))}
      {i3(index) && (
        <mesh position={[0.15, 0.85, 0.1]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial color="#ffd0e0" emissive="#ffd0e0" emissiveIntensity={0.3} />
        </mesh>
      )}
    </group>
  )
}
const i3 = (i: number) => i % 3 === 0 // a few bushes have little flowers

function BabyBunny({ n, bush }: { n: number; bush: number }) {
  const ref = useRef<THREE.Group>(null)
  const found = useGame((s) => s.bunniesFound.includes(bush))
  const t0 = useRef<number | null>(null)
  const from = SPOTS.bushes[bush]
  const to = { x: SPOTS.mochi.x - 0.8 + n * 0.55, z: SPOTS.mochi.z + 0.7 }
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.elapsedTime
    if (!found) {
      t0.current = null
      // only the ear tips peek out of the bush
      g.position.set(from.x + 0.05, 0.12 + Math.max(0, Math.sin(t * 0.8 + n * 2)) * 0.12, from.z + 0.05)
      g.rotation.y = Math.sin(t + n) * 0.5
      return
    }
    if (t0.current === null) t0.current = t
    const k = Math.min(1, (t - t0.current) / 2.4)
    const e = k * k * (3 - 2 * k)
    g.position.set(
      THREE.MathUtils.lerp(from.x, to.x, e),
      Math.abs(Math.sin(k * Math.PI * 6)) * 0.3 * (1 - k) + (k >= 1 ? Math.abs(Math.sin(t * 3 + n)) * 0.05 : 0),
      THREE.MathUtils.lerp(from.z, to.z, e),
    )
    g.rotation.y = k < 1 ? Math.atan2(to.x - from.x, to.z - from.z) : Math.sin(t + n) * 0.4
  })
  return (
    <group ref={ref}>
      <Bunny scale={0.55} color={['#fff0f3', '#f9e3d3', '#e8dcf7'][n]} />
    </group>
  )
}

export function Grove() {
  const flowers = useMemo(() => scatterFlowers('grove', 90, ['#ffd0e0', '#fff4ea', '#f7a8c4']), [])
  const isl = ISLANDS.grove
  return (
    <group>
      <Npc id="mochi" position={SPOTS.mochi} yaw={0.6}>
        <MomBunny />
      </Npc>
      {SPOTS.bunnyBushes.map((b, n) => (
        <BabyBunny key={b} n={n} bush={b} />
      ))}
      {SPOTS.bushes.map((_, i) => (
        <Bush key={i} index={i} />
      ))}
      <CherryTree position={v(SPOTS.oldTree)} scale={1.25} old />
      {SPOTS.groveTrees.map((t, i) => (
        <CherryTree key={i} position={v(t)} scale={0.8 + i * 0.08} />
      ))}
      <Rock position={v(at('grove', -2.6, -4.8), 0.2)} scale={0.9} />
      <Petals position={[isl.x, 0, isl.z]} area={isl.R * 1.6} count={90} />
      <FlowerField spots={flowers} />
    </group>
  )
}

// =================================================================== MOON LAKE

function Koi({ c, radius, speed, phase, color }: { c: { x: number; z: number }; radius: number; speed: number; phase: number; color: string }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const a = clock.elapsedTime * speed + phase
    ref.current.position.set(c.x + Math.cos(a) * radius, 0.03, c.z + Math.sin(a) * radius)
    ref.current.rotation.y = -a + (speed > 0 ? Math.PI : 0)
  })
  return (
    <group ref={ref}>
      <mesh scale={[0.12, 0.05, 0.3]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.33]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.3]}>
        <coneGeometry args={[0.1, 0.15, 4]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  )
}

export function Lake() {
  const flowers = useMemo(() => scatterFlowers('lake', 70, ['#c9b6ff', '#fff4ea', '#8fd3e8']), [])
  const c = SPOTS.lakeWater
  const dockDir = Math.atan2(c.x - SPOTS.quack.x, c.z - SPOTS.quack.z)
  return (
    <group>
      <Water center={c} radius={SPOTS.lakeRadius} />
      {[
        [0.9, 0.6],
        [-0.8, -1.2],
        [1.6, -1.6],
        [-1.6, 0.4],
        [0.2, -2.2],
      ].map(([lx, lz], i) => (
        <group key={i} position={[c.x + lx, 0.05, c.z + lz]}>
          <mesh rotation={[-Math.PI / 2, 0, i * 1.3]}>
            <circleGeometry args={[0.32, 14, 0.3, Math.PI * 1.8]} />
            <meshStandardMaterial color={COL.leaf} side={THREE.DoubleSide} />
          </mesh>
          {i % 2 === 0 && (
            <mesh position={[0.06, 0.1, 0]}>
              <icosahedronGeometry args={[0.12, 0]} />
              <meshStandardMaterial color="#ffc2d6" emissive="#f06c9b" emissiveIntensity={0.8} flatShading toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
      <Koi c={c} radius={1.5} speed={0.35} phase={0} color="#ff9a5c" />
      <Koi c={c} radius={2.3} speed={-0.25} phase={2} color="#fff4ea" />
      <Koi c={c} radius={1.0} speed={0.5} phase={4} color="#f06c9b" />
      {/* dock under the captain */}
      <group position={[SPOTS.quack.x, 0, SPOTS.quack.z]} rotation={[0, dockDir, 0]}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[0, 0.06, -0.5 + i * 0.32]} castShadow receiveShadow>
            <boxGeometry args={[1.1, 0.06, 0.28]} />
            <meshStandardMaterial color={i % 2 ? COL.wood : '#b97c52'} />
          </mesh>
        ))}
        {[-0.55, 0.55].map((x) => (
          <mesh key={x} position={[x, 0.2, 1.1]}>
            <cylinderGeometry args={[0.06, 0.06, 0.6, 6]} />
            <meshStandardMaterial color={COL.bark} />
          </mesh>
        ))}
        {/* bucket */}
        <mesh position={[0.4, 0.2, -0.3]} castShadow>
          <cylinderGeometry args={[0.14, 0.11, 0.25, 10]} />
          <meshStandardMaterial color="#5fb8ff" />
        </mesh>
      </group>
      <Npc id="quack" position={SPOTS.quack} yaw={dockDir}>
        <Duck />
      </Npc>
      <group position={v(SPOTS.boat, 0.18)} rotation={[0, 0.9, 0.06]}>
        <mesh scale={[0.6, 0.3, 1.3]} castShadow>
          <sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#f3e6d8" side={THREE.DoubleSide} flatShading />
        </mesh>
        <mesh position={[0, -0.02, 0]} scale={[0.55, 1, 1.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1, 16]} />
          <meshStandardMaterial color={COL.wood} />
        </mesh>
      </group>
      <PineTree position={v(at('lake', 5.0, -2.4))} scale={1.1} />
      <PineTree position={v(at('lake', -5.2, -0.8))} scale={0.9} tint={1} />
      <PineTree position={v(at('lake', 1.6, 5.8))} scale={0.8} />
      <LampPost position={v(at('lake', -4.2, 4.0))} />
      <FlowerField spots={flowers} />
    </group>
  )
}

// =================================================================== SLEEPY MEADOW

function SleepyCat() {
  const ref = useRef<THREE.Group>(null)
  const awake = useGame((s) => s.quests.biscuit >= 3)
  const t0 = useRef<number | null>(null)
  const from = SPOTS.biscuit
  const to = SPOTS.catAwakeSpot
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    if (!awake) {
      t0.current = null
      g.position.set(from.x, 0.16, from.z)
      return
    }
    if (t0.current === null) t0.current = clock.elapsedTime
    const k = Math.min(1, (clock.elapsedTime - t0.current) / 2.6)
    const e = k * k * (3 - 2 * k)
    g.position.set(THREE.MathUtils.lerp(from.x, to.x, e), 0.02 + Math.abs(Math.sin(k * 20)) * 0.05 * (1 - k), THREE.MathUtils.lerp(from.z, to.z, e))
  })
  return (
    <group ref={ref}>
      <Npc id="biscuit" position={{ x: 0, z: 0 }} yaw={0.5} markerY={1.2}>
        <Cat awake={awake} />
      </Npc>
    </group>
  )
}

export function Meadow() {
  const awake = useGame((s) => s.quests.biscuit >= 3)
  const flowers = useMemo(() => scatterFlowers('meadow', 150, ['#ffd37a', '#fff4ea', '#ffd0e0', '#f06c9b']), [])
  const sunflowers = useMemo(() => {
    const r = seeded(55)
    const out: V3[] = []
    for (let i = 0; i < 18; i++) {
      const a = Math.PI + 0.2 + r() * 2.6
      const d = 3.4 + r() * 2
      const x = ISLANDS.meadow.x + Math.cos(a) * d
      const z = ISLANDS.meadow.z + Math.sin(a) * d
      if (isClear(x, z, 0.3)) out.push([x, 0, z])
    }
    return out
  }, [])
  return (
    <group>
      <mesh position={v(SPOTS.biscuit, 0.07)} scale={[0.75, 0.12, 0.75]} castShadow receiveShadow>
        <sphereGeometry args={[1, 18, 10]} />
        <meshStandardMaterial color="#c9b6ff" />
      </mesh>
      {/* the corner of a letter peeking out from under the cat */}
      {!awake && (
        <mesh position={[SPOTS.biscuit.x + 0.42, 0.2, SPOTS.biscuit.z + 0.38]} rotation={[-1.2, 0, 0.5]}>
          <planeGeometry args={[0.26, 0.18]} />
          <meshStandardMaterial color={COL.paper} emissive="#ffd9a8" emissiveIntensity={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}
      <SleepyCat />
      {sunflowers.map((p, i) => (
        <Sunflower key={i} position={p} scale={0.8 + (i % 4) * 0.12} />
      ))}
      <Bench position={v(SPOTS.meadowBench)} rotation={[0, 0.7, 0]} />
      <PineTree position={v(at('meadow', 4.4, 1.6))} scale={1.0} />
      <CherryTree position={v(at('meadow', 3.6, -3.4))} scale={0.75} />
      <LampPost position={v(at('meadow', -1.2, 4.6))} />
      <FlowerField spots={flowers} />
    </group>
  )
}

// =================================================================== LANTERN GARDEN

function Chest() {
  const lid = useRef<THREE.Group>(null)
  const open = useGame((s) => s.chestOpen)
  const taken = useGame((s) => s.quests.hoot >= 3)
  useFrame((_, dt) => {
    if (lid.current) lid.current.rotation.x = THREE.MathUtils.damp(lid.current.rotation.x, open ? -1.9 : 0, 3, dt)
  })
  return (
    <group position={v(SPOTS.chest)}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.9, 0.5, 0.6]} />
        <meshStandardMaterial color="#8a5a44" flatShading />
      </mesh>
      {[-0.35, 0.35].map((x) => (
        <mesh key={x} position={[x, 0.25, 0]}>
          <boxGeometry args={[0.07, 0.52, 0.62]} />
          <meshStandardMaterial color={COL.gold} metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
      <group ref={lid} position={[0, 0.5, -0.3]}>
        <mesh position={[0, 0.1, 0.3]} castShadow>
          <boxGeometry args={[0.92, 0.2, 0.62]} />
          <meshStandardMaterial color="#9b6a50" flatShading />
        </mesh>
        <mesh position={[0, 0.05, 0.62]}>
          <boxGeometry args={[0.14, 0.16, 0.04]} />
          <meshStandardMaterial color={COL.gold} metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
      {open && !taken && <FloatingEnvelope position={[0, 1.0, 0]} />}
    </group>
  )
}

export function LanternGarden() {
  const lit = useGame((s) => s.lanternsLit)
  const open = useGame((s) => s.chestOpen)
  const flowers = useMemo(() => scatterFlowers('lanterns', 80, ['#ffd37a', '#ffb38a', '#fff4ea']), [])
  const isl = ISLANDS.lanterns
  return (
    <group>
      {SPOTS.lanterns.map((p, i) => (
        <StoneLantern key={i} position={v(p)} lit={open || lit.includes(i)} color={LANTERN_COLORS[LANTERN_SLOTS[i]]} />
      ))}
      <Chest />
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2
        return (
          <mesh key={i} position={[isl.x + Math.cos(a) * 2.0, 0.02, SPOTS.chest.z + Math.sin(a) * 2.0]} rotation={[-Math.PI / 2, 0, a]} receiveShadow>
            <circleGeometry args={[0.26, 7]} />
            <meshStandardMaterial color={COL.stone} flatShading />
          </mesh>
        )
      })}
      <Npc id="hoot" position={SPOTS.hoot} yaw={-0.5} markerY={1.95}>
        <Owl />
      </Npc>
      <PineTree position={v(at('lanterns', -4.8, -2.6))} scale={1.2} />
      <PineTree position={v(at('lanterns', 4.6, -2.8))} scale={1.0} tint={1} />
      <CherryTree position={v(at('lanterns', -4.0, 3.4))} scale={0.75} />
      <FlowerField spots={flowers} />
    </group>
  )
}

// =================================================================== STAR LOOKOUT

function Telescope() {
  const tube = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (tube.current) tube.current.rotation.y = Math.sin(clock.elapsedTime * 0.3) * 0.15
  })
  return (
    <group position={v(SPOTS.telescope)}>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[0.9, 1.0, 0.12, 16]} />
        <meshStandardMaterial color={COL.stone} flatShading />
      </mesh>
      {[0, 2.1, 4.2].map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.25, 0.55, Math.sin(a) * 0.25]} rotation={[Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 1.0, 5]} />
          <meshStandardMaterial color="#3d2f4f" />
        </mesh>
      ))}
      <group ref={tube} position={[0, 1.08, 0]}>
        <group rotation={[-0.7, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.11, 0.15, 1.1, 14]} />
            <meshStandardMaterial color={COL.gold} metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.56, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.04, 14]} />
            <meshStandardMaterial color="#c9b6ff" emissive="#c9b6ff" emissiveIntensity={1.5} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

export function StarLookout() {
  const crystals = useMemo(() => {
    const r = seeded(808)
    return Array.from({ length: 10 }, () => {
      const a = r() * Math.PI * 2
      const d = 3 + r() * 2.2
      return { p: [ISLANDS.stars.x + Math.cos(a) * d, 0.3, ISLANDS.stars.z + Math.sin(a) * d] as V3, s: 0.6 + r() * 0.8, c: r() > 0.5 ? '#c9b6ff' : '#8fd3e8' }
    })
  }, [])
  const flowers = useMemo(() => scatterFlowers('stars', 60, ['#c9b6ff', '#8fd3e8', '#fff4ea']), [])
  return (
    <group>
      <Telescope />
      <Npc id="nova" position={SPOTS.nova} yaw={0.6}>
        <Raccoon />
      </Npc>
      {crystals.map((c, i) => (isClear(c.p[0], c.p[2], 0.3) ? <Crystal key={i} position={c.p} scale={c.s} color={c.c} /> : null))}
      <PineTree position={v(at('stars', 3.6, 2.6))} scale={0.9} />
      <Rock position={v(at('stars', 2.0, -3.6), 0.2)} scale={1.0} />
      <LampPost position={v(at('stars', -2.6, -3.4))} />
      <FlowerField spots={flowers} />
    </group>
  )
}

// =================================================================== MELODY COVE

export const PAD_COLORS = ['#ff7eb3', '#ffc94d', '#5fb8ff', '#8be08b']

function SingingPads() {
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const c = SPOTS.melodyPond
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    refs.current.forEach((m, i) => {
      if (!m) return
      const on = Math.floor(t * 1.2) % 4 === i
      const mat = m.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, on ? 1.6 : 0.25, 0.1)
    })
  })
  return (
    <>
      {PAD_COLORS.map((col, i) => {
        const a = (i / 4) * Math.PI * 2 + 0.4
        return (
          <mesh key={i} ref={(m) => void (refs.current[i] = m)} position={[c.x + Math.cos(a) * 1.3, 0.06, c.z + Math.sin(a) * 1.3]} rotation={[-Math.PI / 2, 0, a]}>
            <circleGeometry args={[0.5, 18, 0.3, Math.PI * 1.85]} />
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.25} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        )
      })}
    </>
  )
}

function MusicNotes() {
  const group = useRef<THREE.Group>(null)
  const notes = useMemo(() => {
    const r = seeded(31)
    return Array.from({ length: 8 }, () => ({ x: (r() - 0.5) * 6, z: (r() - 0.5) * 5, sp: 0.3 + r() * 0.3, ph: r() * 10, c: PAD_COLORS[Math.floor(r() * 4)] }))
  }, [])
  const c = ISLANDS.melody
  useFrame(({ clock }) => {
    group.current?.children.forEach((n, i) => {
      const d = notes[i]
      const k = (clock.elapsedTime * d.sp + d.ph) % 4
      n.position.set(c.x + d.x + Math.sin(k * 2) * 0.3, 0.6 + k * 0.8, c.z + d.z)
      n.scale.setScalar(Math.sin((k / 4) * Math.PI) * 1.2)
      n.rotation.y = k
    })
  })
  return (
    <group ref={group}>
      {notes.map((n, i) => (
        <group key={i}>
          <mesh>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshStandardMaterial color={n.c} emissive={n.c} emissiveIntensity={1.5} toneMapped={false} />
          </mesh>
          <mesh position={[0.06, 0.13, 0]}>
            <boxGeometry args={[0.02, 0.26, 0.02]} />
            <meshStandardMaterial color={n.c} emissive={n.c} emissiveIntensity={1.5} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Mushroom({ position, scale = 1, color = '#f06c9b' }: { position: V3; scale?: number; color?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.07, 0.1, 0.4, 8]} />
        <meshStandardMaterial color="#fff4ea" />
      </mesh>
      <mesh position={[0, 0.4, 0]} scale={[1, 0.6, 1]} castShadow>
        <sphereGeometry args={[0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function MelodyCove() {
  const flowers = useMemo(() => scatterFlowers('melody', 80, ['#8be08b', '#5fb8ff', '#fff4ea']), [])
  return (
    <group>
      <Water center={SPOTS.melodyPond} radius={SPOTS.melodyPondRadius} deep="#1f4f5f" shallow="#6fd6c4" />
      <SingingPads />
      <MusicNotes />
      <Npc id="bao" position={SPOTS.bao} yaw={-0.6} markerY={1.55}>
        <Frog />
      </Npc>
      <Mushroom position={v({ x: SPOTS.bao.x - 3.2, z: SPOTS.bao.z + 1.6 })} scale={1.4} color="#c9b6ff" />
      <Mushroom position={v(at('melody', 3.4, -2.6))} scale={1.1} />
      <Mushroom position={v(at('melody', -4.2, 2.6))} scale={0.9} color="#5fb8ff" />
      <Mushroom position={v(at('melody', 4.2, 2.8))} scale={0.8} color="#ffc94d" />
      <PineTree position={v(at('melody', -4.6, -2.8))} scale={1.0} />
      <CherryTree position={v(at('melody', 2.4, -4.6))} scale={0.8} />
      <FlowerField spots={flowers} />
    </group>
  )
}

// =================================================================== COOKIE CLIFF

function Cupcake({ position, scale = 1, frosting = '#ffd0e0' }: { position: V3; scale?: number; frosting?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.28, 0.5, 12]} />
        <meshStandardMaterial color="#c98b5e" flatShading />
      </mesh>
      {[0.55, 0.78, 0.98].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} castShadow>
          <sphereGeometry args={[0.42 - i * 0.12, 16, 12]} />
          <meshStandardMaterial color={frosting} />
        </mesh>
      ))}
      <mesh position={[0, 1.16, 0]}>
        <sphereGeometry args={[0.09, 10, 8]} />
        <meshStandardMaterial color="#e5566f" emissive="#e5566f" emissiveIntensity={0.4} />
      </mesh>
    </group>
  )
}

function CandyCane({ position, rot = 0 }: { position: V3; rot?: number }) {
  return (
    <group position={position} rotation={[0, rot, 0]}>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[0, 0.1 + i * 0.16, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.16, 8]} />
          <meshStandardMaterial color={i % 2 ? '#ffffff' : '#e5566f'} />
        </mesh>
      ))}
      <mesh position={[0.18, 1.35, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.18, 0.07, 8, 12, Math.PI]} />
        <meshStandardMaterial color="#e5566f" />
      </mesh>
    </group>
  )
}

function Bakery() {
  const p = SPOTS.bakery
  const smoke = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    smoke.current?.children.forEach((c, i) => {
      const k = (clock.elapsedTime * 0.4 + i / 3) % 1
      c.position.set(0.9 + Math.sin(k * 6) * 0.1, 3.0 + k * 1.5, -0.4)
      c.scale.setScalar(0.15 + k * 0.3)
      ;((c as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = 1 - k
    })
  })
  return (
    <group position={v(p)} rotation={[0, -0.3, 0]}>
      <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 1.6, 2.0]} />
        <meshStandardMaterial color="#ffd0e0" />
      </mesh>
      {/* frosting roof */}
      <mesh position={[0, 1.95, 0]} castShadow>
        <coneGeometry args={[1.9, 1.2, 4]} />
        <meshStandardMaterial color="#fff4ea" flatShading />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 1.3, 1.6, Math.sin(a) * 1.05]}>
            <sphereGeometry args={[0.2, 10, 8]} />
            <meshStandardMaterial color="#fff4ea" />
          </mesh>
        )
      })}
      <mesh position={[0, 2.6, 0]}>
        <sphereGeometry args={[0.2, 12, 10]} />
        <meshStandardMaterial color="#e5566f" />
      </mesh>
      {/* door + windows */}
      <mesh position={[-0.5, 0.55, 1.01]}>
        <planeGeometry args={[0.6, 1.0]} />
        <meshStandardMaterial color="#a0623e" />
      </mesh>
      <mesh position={[0.6, 0.9, 1.01]}>
        <planeGeometry args={[0.6, 0.5]} />
        <meshStandardMaterial color="#ffe0a0" emissive="#ffc876" emissiveIntensity={2} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.45, 1.02]}>
        <planeGeometry args={[1.6, 0.3]} />
        <meshStandardMaterial color="#f06c9b" />
      </mesh>
      {/* chimney */}
      <mesh position={[0.9, 2.5, -0.4]}>
        <cylinderGeometry args={[0.15, 0.15, 0.8, 8]} />
        <meshStandardMaterial color="#c98b5e" />
      </mesh>
      <group ref={smoke}>
        {[0, 1, 2].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#fff4ea" transparent />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export function CookieCliff() {
  const flowers = useMemo(() => scatterFlowers('cookie', 70, ['#ffd0e0', '#fff4ea', '#ffd37a']), [])
  return (
    <group>
      <Bakery />
      <Npc id="waddles" position={SPOTS.waddles} yaw={-0.8}>
        <Penguin />
      </Npc>
      {/* outdoor oven */}
      <group position={v(SPOTS.oven)}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <sphereGeometry args={[0.7, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#c98b5e" flatShading />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 0.5, 14]} />
          <meshStandardMaterial color="#b97c52" flatShading />
        </mesh>
        <mesh position={[0, 0.45, 0.7]}>
          <circleGeometry args={[0.25, 14, 0, Math.PI]} />
          <meshStandardMaterial color="#ffb347" emissive="#ff8a3c" emissiveIntensity={2.5} toneMapped={false} />
        </mesh>
      </group>
      <Cupcake position={v(at('cookie', 3.6, 2.4))} scale={1.3} />
      <Cupcake position={v(at('cookie', -3.6, 2.6))} scale={1.0} frosting="#c9b6ff" />
      <Cupcake position={v(at('cookie', 4.4, -1.0))} scale={0.8} frosting="#8fd3e8" />
      <CandyCane position={v(at('cookie', -1.6, 4.4))} rot={0.4} />
      <CandyCane position={v(at('cookie', 2.0, 4.6))} rot={-0.6} />
      <CandyCane position={v(at('cookie', -4.6, -0.8))} rot={1.2} />
      {/* giant donut */}
      <mesh position={v(at('cookie', -1.4, -4.6), 0.5)} rotation={[0.2, 0.5, 0]} castShadow>
        <torusGeometry args={[0.6, 0.28, 12, 24]} />
        <meshStandardMaterial color="#f7a8c4" />
      </mesh>
      <FlowerField spots={flowers} />
    </group>
  )
}
