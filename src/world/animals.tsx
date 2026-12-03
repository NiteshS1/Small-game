import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { NpcId } from '../config'
import { getState, playerPos, useGame } from '../store'
import { getHeartGeometry } from './heart'
import { needsYou } from './quests'

type V3 = [number, number, number]

// ----------------------------------------------------------------- tiny primitives

function Ball({ c, p = [0, 0, 0], s = 1, r = 0.5, rot, flat = false, emissive }: { c: string; p?: V3; s?: number | V3; r?: number; rot?: V3; flat?: boolean; emissive?: number }) {
  return (
    <mesh position={p} scale={s} rotation={rot} castShadow>
      <sphereGeometry args={[r, flat ? 10 : 22, flat ? 8 : 16]} />
      <meshStandardMaterial color={c} roughness={0.6} flatShading={flat} emissive={emissive ? c : '#000'} emissiveIntensity={emissive ?? 0} />
    </mesh>
  )
}

function Cone({ c, p, r, h, rot, seg = 8 }: { c: string; p: V3; r: number; h: number; rot?: V3; seg?: number }) {
  return (
    <mesh position={p} rotation={rot} castShadow>
      <coneGeometry args={[r, h, seg]} />
      <meshStandardMaterial color={c} roughness={0.6} />
    </mesh>
  )
}

function Eyes({ y, z, gap, r = 0.045, closed = false }: { y: number; z: number; gap: number; r?: number; closed?: boolean }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current || closed) return
    const t = clock.elapsedTime + gap * 10
    const blink = t % 4 < 0.12 ? 0.1 : 1
    ref.current.children.forEach((c) => (c.scale.y = blink))
  })
  return (
    <group ref={ref}>
      {[-gap, gap].map((x) => (
        <group key={x} position={[x, y, z]} scale={closed ? [1.4, 0.3, 1] : 1}>
          <mesh>
            <sphereGeometry args={[r, 12, 10]} />
            <meshStandardMaterial color="#2a1f4a" roughness={0.2} />
          </mesh>
          {!closed && (
            <mesh position={[r * 0.35, r * 0.35, r * 0.8]}>
              <sphereGeometry args={[r * 0.35, 8, 6]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}

function Blush({ y, z, gap }: { y: number; z: number; gap: number }) {
  return (
    <>
      {[-gap, gap].map((x) => (
        <mesh key={x} position={[x, y, z]} rotation={[0, x * 1.6, 0]}>
          <circleGeometry args={[0.05, 12]} />
          <meshBasicMaterial color="#f7a8c4" transparent opacity={0.85} />
        </mesh>
      ))}
    </>
  )
}

// ----------------------------------------------------------------- species

export function Fox() {
  const o = '#ff9a5c'
  return (
    <group>
      <Ball c={o} p={[0, 0.42, 0]} s={[0.85, 1, 0.85]} r={0.38} />
      <Ball c="#fff4ea" p={[0, 0.38, 0.16]} s={[0.6, 0.8, 0.5]} r={0.38} />
      <Ball c={o} p={[0, 0.92, 0.04]} r={0.3} />
      <Ball c="#fff4ea" p={[0, 0.84, 0.24]} s={[1, 0.7, 1]} r={0.14} />
      <Ball c="#2a1f4a" p={[0, 0.88, 0.37]} r={0.04} />
      <Cone c={o} p={[-0.16, 1.2, 0]} r={0.1} h={0.24} rot={[0, 0, 0.25]} seg={4} />
      <Cone c={o} p={[0.16, 1.2, 0]} r={0.1} h={0.24} rot={[0, 0, -0.25]} seg={4} />
      <Eyes y={0.98} z={0.25} gap={0.11} />
      <Blush y={0.88} z={0.26} gap={0.19} />
      {/* postman cap */}
      <mesh position={[0, 1.15, 0.02]} castShadow>
        <cylinderGeometry args={[0.2, 0.22, 0.12, 16]} />
        <meshStandardMaterial color="#3e5aa8" />
      </mesh>
      <mesh position={[0, 1.1, 0.2]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.26, 0.03, 0.14]} />
        <meshStandardMaterial color="#2a3f80" />
      </mesh>
      {/* satchel */}
      <mesh position={[0.3, 0.4, 0.05]} rotation={[0, 0, 0.1]} castShadow>
        <boxGeometry args={[0.14, 0.24, 0.3]} />
        <meshStandardMaterial color="#a0623e" />
      </mesh>
      <mesh position={[0.31, 0.42, 0.21]}>
        <boxGeometry args={[0.1, 0.06, 0.02]} />
        <meshStandardMaterial color="#fff4ea" />
      </mesh>
      {/* tail */}
      <group position={[0, 0.3, -0.35]} rotation={[0.9, 0, 0]}>
        <Ball c={o} p={[0, 0.15, 0]} s={[0.7, 1.4, 0.7]} r={0.18} />
        <Ball c="#fff4ea" p={[0, 0.4, 0]} s={[0.6, 0.8, 0.6]} r={0.12} />
      </group>
    </group>
  )
}

export function Parrot() {
  const g = '#4fbf73'
  return (
    <group>
      {/* perch */}
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.06, 1.2, 6]} />
        <meshStandardMaterial color="#7a5243" />
      </mesh>
      <mesh position={[0, 1.2, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.035, 0.7, 6]} />
        <meshStandardMaterial color="#7a5243" />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.3, 0.34, 0.05, 12]} />
        <meshStandardMaterial color="#7a5243" />
      </mesh>
      <group position={[0, 1.2, 0]}>
        <Ball c={g} p={[0, 0.25, 0]} s={[0.8, 1.1, 0.8]} r={0.2} />
        <Ball c="#ffd37a" p={[0, 0.2, 0.09]} s={[0.55, 0.8, 0.4]} r={0.18} />
        <Ball c={g} p={[0, 0.52, 0.03]} r={0.15} />
        <Cone c="#e5566f" p={[0, 0.48, 0.2]} r={0.05} h={0.12} rot={[Math.PI / 2 + 0.5, 0, 0]} />
        <Eyes y={0.56} z={0.12} gap={0.07} r={0.03} />
        <Ball c="#e5566f" p={[0, 0.68, -0.02]} s={[0.4, 1, 0.6]} r={0.08} />
        {[-1, 1].map((sd) => (
          <Ball key={sd} c="#3a9a5c" p={[sd * 0.16, 0.25, -0.02]} s={[0.35, 1, 0.8]} r={0.17} />
        ))}
        <mesh position={[0, 0.0, -0.16]} rotation={[-0.4, 0, 0]}>
          <boxGeometry args={[0.1, 0.36, 0.03]} />
          <meshStandardMaterial color="#3e5aa8" />
        </mesh>
      </group>
    </group>
  )
}

export function Bunny({ scale = 1, color = '#fff0f3' }: { scale?: number; color?: string }) {
  return (
    <group scale={scale}>
      <Ball c={color} p={[0, 0.3, 0]} s={[0.9, 0.85, 1]} r={0.3} />
      <Ball c={color} p={[0, 0.66, 0.08]} r={0.22} />
      {[-0.08, 0.08].map((x) => (
        <group key={x} position={[x, 0.85, 0.02]} rotation={[0, 0, x * -2]}>
          <Ball c={color} p={[0, 0.17, 0]} s={[0.4, 1.4, 0.3]} r={0.14} />
          <Ball c="#f7a8c4" p={[0, 0.17, 0.03]} s={[0.22, 1.1, 0.2]} r={0.13} />
        </group>
      ))}
      <Eyes y={0.7} z={0.26} gap={0.08} r={0.035} />
      <Ball c="#f06c9b" p={[0, 0.63, 0.29]} r={0.025} />
      <Blush y={0.62} z={0.24} gap={0.13} />
      <Ball c="#ffffff" p={[0, 0.25, -0.3]} r={0.09} />
    </group>
  )
}

export function MomBunny() {
  return (
    <group>
      <Bunny scale={1.4} color="#f9d9e3" />
      {/* apron */}
      <mesh position={[0, 0.4, 0.33]} rotation={[0.1, 0, 0]}>
        <planeGeometry args={[0.36, 0.34]} />
        <meshStandardMaterial color="#fff4ea" side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

export function Duck() {
  const y = '#ffd96a'
  return (
    <group>
      <Ball c={y} p={[0, 0.35, 0]} s={[0.9, 0.85, 1.1]} r={0.34} />
      <Ball c={y} p={[0, 0.82, 0.08]} r={0.24} />
      <mesh position={[0, 0.76, 0.32]} scale={[1, 0.35, 1]} castShadow>
        <sphereGeometry args={[0.12, 12, 8]} />
        <meshStandardMaterial color="#ff9a3c" />
      </mesh>
      <Eyes y={0.88} z={0.28} gap={0.1} />
      <Blush y={0.78} z={0.26} gap={0.17} />
      {[-1, 1].map((sd) => (
        <Ball key={sd} c="#f2c14e" p={[sd * 0.3, 0.38, -0.02]} s={[0.3, 0.7, 0.9]} r={0.25} />
      ))}
      <Ball c="#ff9a3c" p={[-0.12, 0.03, 0.12]} s={[1, 0.3, 1.4]} r={0.08} />
      <Ball c="#ff9a3c" p={[0.12, 0.03, 0.12]} s={[1, 0.3, 1.4]} r={0.08} />
      {/* captain hat */}
      <mesh position={[0, 1.04, 0.06]} castShadow>
        <cylinderGeometry args={[0.2, 0.17, 0.12, 16]} />
        <meshStandardMaterial color="#fff4ea" />
      </mesh>
      <mesh position={[0, 0.98, 0.06]}>
        <cylinderGeometry args={[0.2, 0.2, 0.04, 16]} />
        <meshStandardMaterial color="#2a1f4a" />
      </mesh>
      <mesh position={[0, 0.97, 0.24]} rotation={[0.25, 0, 0]}>
        <boxGeometry args={[0.22, 0.02, 0.1]} />
        <meshStandardMaterial color="#2a1f4a" />
      </mesh>
      {/* fishing rod */}
      <group position={[0.3, 0.45, 0.15]} rotation={[0.9, 0, -0.2]}>
        <mesh position={[0, 0.7, 0]}>
          <cylinderGeometry args={[0.015, 0.025, 1.5, 5]} />
          <meshStandardMaterial color="#7a5243" />
        </mesh>
      </group>
    </group>
  )
}

/** Biscuit: sleeps on the letter until she gets a fish. */
export function Cat({ awake }: { awake: boolean }) {
  const fur = '#f2a65a'
  const tail = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const zzz = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (tail.current) tail.current.rotation.y = Math.sin(t * (awake ? 4 : 1.2)) * 0.4
    if (body.current && !awake) body.current.scale.set(1, 0.88 + Math.sin(t * 1.4) * 0.04, 1)
    if (body.current && awake) body.current.scale.set(1, 1, 1)
    if (zzz.current) {
      zzz.current.visible = !awake
      zzz.current.children.forEach((c, i) => {
        const k = (t * 0.45 + i / 3) % 1
        c.position.set(0.2 + k * 0.4, 0.55 + k * 0.9, 0.1)
        c.scale.setScalar(0.6 + k)
        ;((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = Math.sin(k * Math.PI)
      })
    }
  })
  return (
    <group>
      <group ref={body}>
        <Ball c={fur} p={[0, 0.22, 0]} s={[0.66, 0.5, 0.86]} r={0.46} />
        <Ball c="#fff4ea" p={[0, 0.2, 0.18]} s={[0.45, 0.35, 0.5]} r={0.4} />
        <Ball c={fur} p={[0, 0.4, 0.38]} r={0.21} />
        {[-0.1, 0.1].map((x) => (
          <Cone key={x} c={fur} p={[x, 0.6, 0.36]} r={0.07} h={0.15} rot={[0, 0, x * -3]} seg={4} />
        ))}
        <Eyes y={0.43} z={0.56} gap={0.08} r={0.028} closed={!awake} />
        <Ball c="#f06c9b" p={[0, 0.38, 0.59]} r={0.02} />
        <Blush y={0.37} z={0.55} gap={0.13} />
        {/* stripes */}
        {[-0.1, 0.05, 0.2].map((z) => (
          <mesh key={z} position={[0, 0.42, z - 0.1]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.3]}>
            <torusGeometry args={[0.16, 0.025, 4, 10, Math.PI]} />
            <meshStandardMaterial color="#d9843f" />
          </mesh>
        ))}
        <group ref={tail} position={[0, 0.18, -0.38]}>
          <mesh position={[0.18, 0, -0.08]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.05, 0.38, 4, 8]} />
            <meshStandardMaterial color={fur} />
          </mesh>
        </group>
      </group>
      <group ref={zzz}>
        {[0, 1, 2].map((i) => (
          <mesh key={i}>
            <torusGeometry args={[0.05, 0.015, 4, 4]} />
            <meshBasicMaterial color="#fff4ea" transparent />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export function Owl() {
  const b = '#9a7bc9'
  return (
    <group>
      {/* stump */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.4, 0.6, 10]} />
        <meshStandardMaterial color="#7a5243" flatShading />
      </mesh>
      <mesh position={[0, 0.61, 0]}>
        <cylinderGeometry args={[0.33, 0.33, 0.02, 10]} />
        <meshStandardMaterial color="#c99b74" />
      </mesh>
      <group position={[0, 0.62, 0]}>
        <Ball c={b} p={[0, 0.38, 0]} s={[1, 1.15, 0.9]} r={0.34} />
        <Ball c="#e8dcf7" p={[0, 0.32, 0.14]} s={[0.7, 0.85, 0.5]} r={0.32} />
        {[-0.12, 0.12].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.55, 0.27]}>
              <circleGeometry args={[0.1, 16]} />
              <meshStandardMaterial color="#ffd37a" />
            </mesh>
            {/* glasses */}
            <mesh position={[x, 0.55, 0.29]}>
              <torusGeometry args={[0.105, 0.012, 6, 20]} />
              <meshStandardMaterial color="#3d2f4f" />
            </mesh>
          </group>
        ))}
        <Eyes y={0.55} z={0.29} gap={0.12} r={0.045} />
        <Cone c="#ff9a3c" p={[0, 0.45, 0.31]} r={0.04} h={0.09} rot={[Math.PI, 0, 0]} seg={4} />
        <Cone c={b} p={[-0.2, 0.78, 0]} r={0.06} h={0.18} rot={[0, 0, 0.4]} seg={4} />
        <Cone c={b} p={[0.2, 0.78, 0]} r={0.06} h={0.18} rot={[0, 0, -0.4]} seg={4} />
        {[-1, 1].map((sd) => (
          <Ball key={sd} c="#7f62ad" p={[sd * 0.32, 0.32, -0.02]} s={[0.3, 0.9, 0.7]} r={0.28} />
        ))}
      </group>
    </group>
  )
}

export function Raccoon() {
  const g = '#9aa3b8'
  return (
    <group>
      <Ball c={g} p={[0, 0.38, 0]} s={[0.85, 1, 0.85]} r={0.36} />
      <Ball c="#e6e3ef" p={[0, 0.34, 0.16]} s={[0.55, 0.75, 0.45]} r={0.36} />
      <Ball c={g} p={[0, 0.86, 0.04]} r={0.27} />
      {/* mask */}
      <mesh position={[0, 0.9, 0.24]} scale={[1.5, 0.55, 0.5]}>
        <sphereGeometry args={[0.13, 14, 10]} />
        <meshStandardMaterial color="#3d3550" />
      </mesh>
      <Ball c="#e6e3ef" p={[0, 0.79, 0.24]} s={[1, 0.7, 1]} r={0.1} />
      <Ball c="#2a1f4a" p={[0, 0.82, 0.33]} r={0.035} />
      <Eyes y={0.91} z={0.3} gap={0.1} r={0.04} />
      {[-0.17, 0.17].map((x) => (
        <Ball key={x} c={g} p={[x, 1.08, 0]} s={[1, 1, 0.5]} r={0.08} />
      ))}
      <group position={[0, 0.3, -0.35]} rotation={[1.0, 0, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <Ball key={i} c={i % 2 ? '#3d3550' : g} p={[0, i * 0.12, 0]} s={[1, 0.6, 1]} r={0.13 - i * 0.01} />
        ))}
      </group>
      {/* tiny star pin */}
      <mesh position={[0.14, 0.52, 0.3]} rotation={[0, 0, 0.3]}>
        <octahedronGeometry args={[0.05, 0]} />
        <meshStandardMaterial color="#ffd37a" emissive="#ffd37a" emissiveIntensity={2} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function Frog() {
  const g = '#6dbf6a'
  return (
    <group>
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.36, 0.42, 0.44, 10]} />
        <meshStandardMaterial color="#7a5243" flatShading />
      </mesh>
      <group position={[0, 0.44, 0]}>
        <Ball c={g} p={[0, 0.22, 0]} s={[1.1, 0.75, 1]} r={0.32} />
        <Ball c="#c9eab0" p={[0, 0.16, 0.12]} s={[0.8, 0.5, 0.6]} r={0.3} />
        {[-0.14, 0.14].map((x) => (
          <group key={x}>
            <Ball c={g} p={[x, 0.46, 0.08]} r={0.11} />
            <Ball c="#fff" p={[x, 0.48, 0.15]} r={0.07} />
          </group>
        ))}
        <Eyes y={0.48} z={0.21} gap={0.14} r={0.038} />
        <mesh position={[0, 0.25, 0.3]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.12, 0.012, 6, 16, Math.PI]} />
          <meshStandardMaterial color="#2a1f4a" />
        </mesh>
        <Blush y={0.3} z={0.29} gap={0.2} />
        {/* bow tie */}
        <Cone c="#f06c9b" p={[-0.07, 0.07, 0.3]} r={0.05} h={0.1} rot={[0, 0, Math.PI / 2]} seg={3} />
        <Cone c="#f06c9b" p={[0.07, 0.07, 0.3]} r={0.05} h={0.1} rot={[0, 0, -Math.PI / 2]} seg={3} />
      </group>
    </group>
  )
}

export function Penguin() {
  return (
    <group>
      <Ball c="#2f3552" p={[0, 0.45, 0]} s={[0.85, 1.15, 0.8]} r={0.38} />
      <Ball c="#fff4ea" p={[0, 0.42, 0.13]} s={[0.65, 0.95, 0.5]} r={0.36} />
      <Eyes y={0.74} z={0.27} gap={0.09} />
      <Cone c="#ff9a3c" p={[0, 0.66, 0.33]} r={0.05} h={0.12} rot={[Math.PI / 2, 0, 0]} seg={6} />
      <Blush y={0.66} z={0.29} gap={0.16} />
      {[-1, 1].map((sd) => (
        <Ball key={sd} c="#2f3552" p={[sd * 0.33, 0.45, 0]} s={[0.25, 0.9, 0.5]} r={0.28} rot={[0, 0, sd * 0.25]} />
      ))}
      <Ball c="#ff9a3c" p={[-0.12, 0.03, 0.12]} s={[1, 0.3, 1.5]} r={0.08} />
      <Ball c="#ff9a3c" p={[0.12, 0.03, 0.12]} s={[1, 0.3, 1.5]} r={0.08} />
      {/* chef hat */}
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 0.16, 14]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {[
        [0, 1.1, 0],
        [-0.1, 1.06, 0.03],
        [0.1, 1.06, -0.03],
      ].map((p, i) => (
        <Ball key={i} c="#ffffff" p={p as V3} r={0.12} />
      ))}
      {/* apron */}
      <mesh position={[0, 0.38, 0.33]} rotation={[0.15, 0, 0]}>
        <planeGeometry args={[0.32, 0.36]} />
        <meshStandardMaterial color="#f7a8c4" side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

// ----------------------------------------------------------------- NPC wrapper

/**
 * Places an animal, turns them toward her when she is close,
 * bounces them while they talk, and floats a heart over them
 * when they have something for her.
 */
export function Npc({
  id,
  position,
  yaw = 0,
  markerY = 1.75,
  children,
}: {
  id: NpcId
  position: { x: number; z: number }
  yaw?: number
  markerY?: number
  children: ReactNode
}) {
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const marker = useRef<THREE.Mesh>(null)
  const heart = useMemo(() => getHeartGeometry(), [])
  const show = useGame((s) => needsYou(id, s))

  useFrame(({ clock }, dt) => {
    const g = root.current
    const b = body.current
    if (!g || !b) return
    const t = clock.elapsedTime
    const dx = playerPos.x - position.x
    const dz = playerPos.z - position.z
    const near = Math.hypot(dx, dz) < 6
    const target = near ? Math.atan2(dx, dz) : yaw + Math.sin(t * 0.3 + position.x) * 0.3
    let diff = target - g.rotation.y
    diff = Math.atan2(Math.sin(diff), Math.cos(diff))
    g.rotation.y += diff * Math.min(1, dt * 4)

    const d = getState().dialogue
    const talking = d && d.lines[d.index]?.who === id
    const bounce = talking ? Math.abs(Math.sin(t * 9)) * 0.06 : Math.sin(t * 2 + position.z) * 0.015
    b.position.y = bounce
    b.scale.y = 1 + (talking ? Math.sin(t * 18) * 0.03 : 0)

    if (marker.current) {
      marker.current.position.y = markerY + Math.sin(t * 2.5) * 0.08
      marker.current.rotation.y = t * 1.8
    }
  })

  return (
    <group position={[position.x, 0, position.z]}>
      <group ref={root} rotation={[0, yaw, 0]}>
        <group ref={body}>{children}</group>
      </group>
      {show && (
        <mesh ref={marker} geometry={heart} scale={0.32}>
          <meshStandardMaterial color="#ffd37a" emissive="#ffb347" emissiveIntensity={2.2} toneMapped={false} />
        </mesh>
      )}
      {/* soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.42, 20]} />
        <meshBasicMaterial color="#2a1f4a" transparent opacity={0.2} depthWrite={false} />
      </mesh>
    </group>
  )
}
