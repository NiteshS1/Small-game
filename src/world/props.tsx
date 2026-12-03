import { forwardRef, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getHeartGeometry } from './heart'
import { seeded } from './layout'

type V3 = [number, number, number]
type P = { position?: V3; rotation?: V3; scale?: number }

export const COL = {
  bark: '#7a5243',
  barkDark: '#5c3b33',
  blossom: '#ff94bf',
  blossomLight: '#ffbcd7',
  blossomDeep: '#f27aa8',
  leaf: '#5e9e6a',
  leafDark: '#467f57',
  stone: '#d8cfd6',
  stoneDark: '#a99bb0',
  wood: '#c98b5e',
  paper: '#fff4ea',
  rose: '#f06c9b',
  gold: '#ffd37a',
}

// ----------------------------------------------------------------- trees

export function CherryTree({ position, scale = 1, old = false }: P & { old?: boolean }) {
  const blobs = useMemo(() => {
    const r = seeded((position?.[0] ?? 1) * 7 + (position?.[2] ?? 1))
    const n = old ? 8 : 5
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + r()
      const d = i === 0 ? 0 : 0.7 + r() * 0.5
      return {
        p: [Math.cos(a) * d, 2.9 + r() * 0.9 + (i === 0 ? 0.4 : 0), Math.sin(a) * d] as V3,
        r: (i === 0 ? 1.25 : 0.8 + r() * 0.35) * (old ? 1.15 : 1),
        c: [COL.blossom, COL.blossomLight, COL.blossomDeep][Math.floor(r() * 3)],
      }
    })
  }, [position, old])
  const trunkR = old ? 0.5 : 0.22
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[trunkR * 0.6, trunkR, 2.3, 8]} />
        <meshStandardMaterial color={old ? COL.barkDark : COL.bark} flatShading />
      </mesh>
      {old &&
        [0, 2.1, 4.2].map((a) => (
          <mesh key={a} position={[Math.cos(a) * 0.45, 0.12, Math.sin(a) * 0.45]} rotation={[0, -a, 0.9]} castShadow>
            <cylinderGeometry args={[0.08, 0.16, 0.7, 5]} />
            <meshStandardMaterial color={COL.barkDark} flatShading />
          </mesh>
        ))}
      <mesh position={[0.4, 2.0, 0.1]} rotation={[0, 0, -0.75]} castShadow>
        <cylinderGeometry args={[0.07, 0.13, 1.1, 5]} />
        <meshStandardMaterial color={COL.bark} flatShading />
      </mesh>
      {blobs.map((b, i) => (
        <mesh key={i} position={b.p} castShadow>
          <icosahedronGeometry args={[b.r, 1]} />
          <meshStandardMaterial color={b.c} flatShading roughness={0.85} emissive={b.c} emissiveIntensity={0.12} />
        </mesh>
      ))}
    </group>
  )
}

export function PineTree({ position, scale = 1, tint = 0 }: P & { tint?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 1, 6]} />
        <meshStandardMaterial color={COL.bark} flatShading />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 1.3 + i * 0.6, 0]} castShadow>
          <coneGeometry args={[0.8 - i * 0.2, 1.3 - i * 0.2, 7]} />
          <meshStandardMaterial color={(i + tint) % 2 ? COL.leaf : COL.leafDark} flatShading />
        </mesh>
      ))}
    </group>
  )
}

export function Rock({ position, scale = 1, rotation }: P) {
  return (
    <mesh position={position} scale={scale} rotation={rotation} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.5, 0]} />
      <meshStandardMaterial color={COL.stoneDark} flatShading />
    </mesh>
  )
}

// ----------------------------------------------------------------- falling petals

export function Petals({ count = 60, area = 10, position }: { count?: number; area?: number; position?: V3 }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const data = useMemo(() => {
    const r = seeded(count + area)
    return Array.from({ length: count }, () => ({
      x: (r() - 0.5) * area,
      z: (r() - 0.5) * area,
      y: r() * 4.5,
      speed: 0.25 + r() * 0.35,
      spin: r() * 6,
    }))
  }, [count, area])
  const m = useMemo(() => new THREE.Object3D(), [])
  useFrame((state, dt) => {
    const mesh = ref.current
    if (!mesh) return
    const t = state.clock.elapsedTime
    data.forEach((p, i) => {
      p.y -= p.speed * dt
      if (p.y < 0.02) p.y = 4.5
      m.position.set(p.x + Math.sin(t + p.spin) * 0.5, p.y, p.z + Math.cos(t * 0.8 + p.spin) * 0.35)
      m.rotation.set(t * 1.3 + p.spin, t + p.spin, 0)
      m.updateMatrix()
      mesh.setMatrixAt(i, m.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} position={position} frustumCulled={false}>
      <circleGeometry args={[0.07, 5]} />
      <meshStandardMaterial color={COL.blossomLight} side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

// ----------------------------------------------------------------- flowers

const FLOWER_COLORS = ['#ffd0e0', '#fff4ea', '#ffd37a', '#c9b6ff', '#f06c9b']

/** Instanced little flowers scattered by a placement function. */
export function FlowerField({ spots }: { spots: { x: number; z: number; s: number; c?: string }[] }) {
  const onMount = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh) return
    const m = new THREE.Object3D()
    const r = seeded(spots.length)
    spots.forEach((f, i) => {
      m.position.set(f.x, 0.12 + f.s, f.z)
      m.scale.setScalar(f.s / 0.07)
      m.updateMatrix()
      mesh.setMatrixAt(i, m.matrix)
      mesh.setColorAt(i, new THREE.Color(f.c ?? FLOWER_COLORS[Math.floor(r() * FLOWER_COLORS.length)]))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
  return (
    <instancedMesh ref={onMount} args={[undefined, undefined, spots.length]} frustumCulled={false}>
      <icosahedronGeometry args={[0.07, 0]} />
      <meshStandardMaterial flatShading roughness={0.7} emissive="#ffb38a" emissiveIntensity={0.12} />
    </instancedMesh>
  )
}

export function Sunflower({ position, scale = 1 }: P) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.025, 0.03, 1.2, 5]} />
        <meshStandardMaterial color={COL.leafDark} />
      </mesh>
      <mesh position={[0.12, 0.5, 0]} rotation={[0, 0, -0.9]}>
        <sphereGeometry args={[0.1, 6, 4]} />
        <meshStandardMaterial color={COL.leaf} flatShading />
      </mesh>
      <group position={[0, 1.22, 0.04]} rotation={[0.3, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.24, 0.24, 0.05, 12]} />
          <meshStandardMaterial color={COL.gold} flatShading />
        </mesh>
        <mesh position={[0, 0.035, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.04, 10]} />
          <meshStandardMaterial color="#7a5243" />
        </mesh>
      </group>
    </group>
  )
}

// ----------------------------------------------------------------- lighting props

export function LampPost({ position, rotation }: P) {
  const bulb = useRef<THREE.PointLight>(null)
  useFrame(({ clock }) => {
    if (bulb.current) bulb.current.intensity = 5 + Math.sin(clock.elapsedTime * 3 + (position?.[0] ?? 0)) * 0.5
  })
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.07, 2.2, 6]} />
        <meshStandardMaterial color="#3d2f4f" />
      </mesh>
      <mesh position={[0, 2.25, 0]}>
        <sphereGeometry args={[0.16, 14, 14]} />
        <meshStandardMaterial color="#fff1c4" emissive="#ffc876" emissiveIntensity={4} toneMapped={false} />
      </mesh>
      <pointLight ref={bulb} position={[0, 2.25, 0]} color="#ffc876" distance={6} decay={1.6} intensity={5} />
    </group>
  )
}

/** Japanese-style stone lantern. `lit` drives the flame. */
export function StoneLantern({ position, lit, color = '#ffb347' }: P & { lit: boolean; color?: string }) {
  const flame = useRef<THREE.Mesh>(null)
  const light = useRef<THREE.PointLight>(null)
  const k = useRef(0)
  useFrame(({ clock }, dt) => {
    k.current = THREE.MathUtils.damp(k.current, lit ? 1 : 0, 3, dt)
    const flick = 1 + Math.sin(clock.elapsedTime * 11 + (position?.[0] ?? 0)) * 0.08
    if (flame.current) {
      const mat = flame.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = 0.2 + k.current * 5 * flick
      flame.current.scale.setScalar(0.6 + k.current * 0.4 * flick)
    }
    if (light.current) light.current.intensity = k.current * 7 * flick
  })
  return (
    <group position={position}>
      <mesh position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.45, 0.2, 6]} />
        <meshStandardMaterial color={COL.stone} flatShading />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.16, 0.7, 6]} />
        <meshStandardMaterial color={COL.stone} flatShading />
      </mesh>
      <mesh position={[0, 0.95, 0]} castShadow>
        <boxGeometry args={[0.5, 0.08, 0.5]} />
        <meshStandardMaterial color={COL.stoneDark} flatShading />
      </mesh>
      {/* firebox corners */}
      {[
        [-0.18, -0.18],
        [0.18, -0.18],
        [-0.18, 0.18],
        [0.18, 0.18],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.17, z]}>
          <boxGeometry args={[0.07, 0.36, 0.07]} />
          <meshStandardMaterial color={COL.stone} flatShading />
        </mesh>
      ))}
      <mesh ref={flame} position={[0, 1.17, 0]}>
        <octahedronGeometry args={[0.12, 0]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.2} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.45, 0]} castShadow>
        <coneGeometry args={[0.45, 0.3, 6]} />
        <meshStandardMaterial color={COL.stoneDark} flatShading />
      </mesh>
      <mesh position={[0, 1.65, 0]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
      </mesh>
      <pointLight ref={light} position={[0, 1.2, 0]} color={color} distance={7} decay={1.5} intensity={0} />
    </group>
  )
}

// ----------------------------------------------------------------- furniture

export function Bench({ position, rotation }: P) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[1.6, 0.08, 0.5]} />
        <meshStandardMaterial color={COL.wood} flatShading />
      </mesh>
      <mesh position={[0, 0.8, -0.22]} rotation={[-0.15, 0, 0]} castShadow>
        <boxGeometry args={[1.6, 0.4, 0.06]} />
        <meshStandardMaterial color={COL.wood} flatShading />
      </mesh>
      {[-0.7, 0.7].map((lx) => (
        <mesh key={lx} position={[lx, 0.22, 0]} castShadow>
          <boxGeometry args={[0.08, 0.45, 0.45]} />
          <meshStandardMaterial color={COL.bark} />
        </mesh>
      ))}
    </group>
  )
}

export function Mailbox({ position, rotation }: P) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.1, 1, 0.1]} />
        <meshStandardMaterial color={COL.bark} />
      </mesh>
      <mesh position={[0, 1.1, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.6, 14, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#e5566f" flatShading side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.0, 0]} castShadow>
        <boxGeometry args={[0.6, 0.2, 0.44]} />
        <meshStandardMaterial color="#e5566f" flatShading />
      </mesh>
      <mesh position={[0.08, 1.3, 0.25]}>
        <boxGeometry args={[0.03, 0.3, 0.03]} />
        <meshStandardMaterial color={COL.gold} />
      </mesh>
    </group>
  )
}

export function Well({ position }: P) {
  return (
    <group position={position}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.75, 0.8, 0.7, 12, 1, true]} />
        <meshStandardMaterial color={COL.stone} flatShading side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.77, 0.08, 6, 14]} />
        <meshStandardMaterial color={COL.stoneDark} flatShading />
      </mesh>
      <mesh position={[0, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.72, 16]} />
        <meshStandardMaterial color="#2c3f6b" emissive="#3c5fa0" emissiveIntensity={0.4} />
      </mesh>
      {[-0.7, 0.7].map((x) => (
        <mesh key={x} position={[x, 1.2, 0]} castShadow>
          <boxGeometry args={[0.1, 1.2, 0.1]} />
          <meshStandardMaterial color={COL.bark} />
        </mesh>
      ))}
      <mesh position={[0, 1.95, 0]} rotation={[0, 0, Math.PI / 4]} castShadow>
        <boxGeometry args={[1.1, 1.1, 1.0]} />
        <meshStandardMaterial color="#d9607e" flatShading />
      </mesh>
      <mesh position={[0, 1.3, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, 1.4, 6]} />
        <meshStandardMaterial color={COL.bark} />
      </mesh>
    </group>
  )
}

export function Signpost({ position, rotation, color = COL.wood }: P & { color?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.6, 0]} castShadow>
        <boxGeometry args={[0.08, 1.2, 0.08]} />
        <meshStandardMaterial color={COL.bark} />
      </mesh>
      <mesh position={[0, 1.05, 0.05]} castShadow>
        <boxGeometry args={[0.7, 0.26, 0.05]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh position={[0.36, 1.05, 0.05]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.18, 0.18, 0.05]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
    </group>
  )
}

// ----------------------------------------------------------------- letters

/** A floating, glowing envelope. Used where a letter is revealed. */
export const FloatingEnvelope = forwardRef<THREE.Group, P & { glow?: boolean }>(function FloatingEnvelope(
  { position, scale = 1, glow = true },
  ref,
) {
  const inner = useRef<THREE.Group>(null)
  const heart = useMemo(() => getHeartGeometry(), [])
  useFrame(({ clock }) => {
    if (!inner.current) return
    const t = clock.elapsedTime
    inner.current.position.y = Math.sin(t * 2) * 0.08
    inner.current.rotation.y = Math.sin(t * 0.9) * 0.5
  })
  return (
    <group ref={ref} position={position} scale={scale}>
      <group ref={inner}>
        <mesh castShadow>
          <boxGeometry args={[0.5, 0.34, 0.035]} />
          <meshStandardMaterial color={COL.paper} emissive="#ffd9a8" emissiveIntensity={glow ? 0.6 : 0.1} />
        </mesh>
        <mesh position={[0, 0.05, 0.02]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 0.1]}>
          <boxGeometry args={[0.24, 0.24, 0.02]} />
          <meshStandardMaterial color="#f9e3d3" />
        </mesh>
        <mesh geometry={heart} position={[0, -0.02, 0.035]} scale={0.11}>
          <meshStandardMaterial color={COL.rose} emissive={COL.rose} emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
        {glow && <pointLight color={COL.gold} intensity={2} distance={2.5} decay={1.8} />}
      </group>
    </group>
  )
})

// ----------------------------------------------------------------- crystals

export function Crystal({ position, scale = 1, color = '#c9b6ff' }: P & { color?: string }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const mat = ref.current.material as THREE.MeshStandardMaterial
    mat.emissiveIntensity = 1.2 + Math.sin(clock.elapsedTime * 1.5 + (position?.[0] ?? 0)) * 0.5
  })
  return (
    <mesh ref={ref} position={position} scale={[scale * 0.6, scale * 1.4, scale * 0.6]} rotation={[0.1, 0.4, 0.15]} castShadow>
      <octahedronGeometry args={[0.45, 0]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} flatShading toneMapped={false} />
    </mesh>
  )
}
