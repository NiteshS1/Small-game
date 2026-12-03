import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { allCollected, getState, setState, useGame } from '../store'
import { getHeartGeometry } from './heart'
import { SPOTS, seeded } from './layout'

const BOX = '#f06c9b'
const RIBBON = '#ffd37a'

function HeartBurst({ active }: { active: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const count = 36
  const heart = useMemo(() => getHeartGeometry(), [])
  const parts = useMemo(() => {
    const r = seeded(3)
    return Array.from({ length: count }, () => {
      const a = r() * Math.PI * 2
      const sp = 0.6 + r() * 1.6
      return {
        vx: Math.cos(a) * sp,
        vz: Math.sin(a) * sp,
        vy: 2.5 + r() * 3,
        s: 0.12 + r() * 0.18,
        spin: (r() - 0.5) * 6,
        delay: r() * 0.4,
      }
    })
  }, [])
  const colors = useMemo(() => ['#f06c9b', '#ffd0e0', '#ffd37a', '#fff4ea'].map((c) => new THREE.Color(c)), [])
  const start = useRef<number | null>(null)
  const m = useMemo(() => new THREE.Object3D(), [])

  useFrame(({ clock }) => {
    const mesh = ref.current
    if (!mesh) return
    if (!active) {
      start.current = null
      mesh.visible = false
      return
    }
    if (start.current === null) {
      start.current = clock.elapsedTime
      parts.forEach((_, i) => mesh.setColorAt(i, colors[i % colors.length]))
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    mesh.visible = true
    const T = clock.elapsedTime - start.current
    parts.forEach((p, i) => {
      const t = Math.max(0, T - p.delay)
      // gentle float upward after the pop
      const y = 0.9 + p.vy * t - 1.6 * t * t * 0.5 + Math.max(0, t - 1.2) * 0.9
      m.position.set(p.vx * t, Math.max(0.6, y), p.vz * t)
      m.rotation.set(0, t * p.spin, Math.sin(t * 3) * 0.3)
      m.scale.setScalar(t > 0 ? p.s * Math.min(1, t * 4) : 0.0001)
      m.updateMatrix()
      mesh.setMatrixAt(i, m.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[heart, undefined, count]} visible={false}>
      <meshStandardMaterial emissive="#f06c9b" emissiveIntensity={0.35} />
    </instancedMesh>
  )
}

export function GiftBox() {
  const group = useRef<THREE.Group>(null)
  const lid = useRef<THREE.Group>(null)
  const glow = useRef<THREE.PointLight>(null)
  const beam = useRef<THREE.Mesh>(null)
  const phase = useGame((s) => s.phase)
  const ready = useGame((s) => allCollected(s))
  const openT = useRef(0)
  const handedOff = useRef(false)
  const opened = phase === 'opening' || phase === 'question' || phase === 'yes'

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const g = group.current
    const l = lid.current
    if (!g || !l) return

    if (opened) {
      openT.current += dt
      const k = Math.min(1, openT.current / 1.1)
      const e = 1 - Math.pow(1 - k, 3)
      l.position.set(e * 1.4, 0.82 + e * 2.2 - k * k * 1.6, e * -0.6)
      l.rotation.set(e * -0.9, e * 2.4, e * 0.7)
      g.scale.setScalar(1)
      if (openT.current > 2.4 && !handedOff.current && getState().phase === 'opening') {
        handedOff.current = true
        setState({ phase: 'question' })
      }
    } else {
      openT.current = 0
      handedOff.current = false
      l.position.set(0, 0.82, 0)
      l.rotation.set(0, 0, 0)
      // impatient wiggle once all letters are read
      const wig = ready ? Math.sin(t * 9) * 0.06 * (Math.sin(t * 1.4) > 0.55 ? 1 : 0) : 0
      g.rotation.z = wig
      const breathe = ready ? 1 + Math.sin(t * 3) * 0.03 : 1
      g.scale.setScalar(breathe)
    }

    if (glow.current) {
      const target = opened ? 14 : ready ? 5 + Math.sin(t * 3) * 1.5 : 0.8
      glow.current.intensity = THREE.MathUtils.damp(glow.current.intensity, target, 4, dt)
    }
    if (beam.current) {
      const m = beam.current.material as THREE.MeshBasicMaterial
      const target = opened ? 0.16 : ready ? 0.09 + Math.sin(t * 2) * 0.03 : 0
      m.opacity = THREE.MathUtils.damp(m.opacity, target, 3, dt)
      beam.current.visible = m.opacity > 0.005
    }
  })

  return (
    <group position={[SPOTS.gift.x, 0, SPOTS.gift.z]}>
      {/* pedestal */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.95, 1.05, 0.16, 20]} />
        <meshStandardMaterial color="#fff4ea" flatShading />
      </mesh>
      <group ref={group} position={[0, 0.16, 0]}>
        {/* box */}
        <mesh position={[0, 0.4, 0]} castShadow>
          <boxGeometry args={[0.9, 0.8, 0.9]} />
          <meshStandardMaterial color={BOX} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[0.18, 0.81, 0.91]} />
          <meshStandardMaterial color={RIBBON} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[0.91, 0.81, 0.18]} />
          <meshStandardMaterial color={RIBBON} roughness={0.4} />
        </mesh>
        {/* lid */}
        <group ref={lid} position={[0, 0.82, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.0, 0.18, 1.0]} />
            <meshStandardMaterial color={BOX} roughness={0.55} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.18, 0.19, 1.01]} />
            <meshStandardMaterial color={RIBBON} />
          </mesh>
          <mesh>
            <boxGeometry args={[1.01, 0.19, 0.18]} />
            <meshStandardMaterial color={RIBBON} />
          </mesh>
          {/* bow */}
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.16, 0.2, 0]} rotation={[0, 0, sd * 0.5]} scale={[1.3, 0.8, 0.6]}>
              <torusGeometry args={[0.12, 0.045, 8, 16]} />
              <meshStandardMaterial color={RIBBON} />
            </mesh>
          ))}
        </group>
        <HeartBurst active={opened} />
      </group>
      <pointLight ref={glow} position={[0, 1.6, 0]} color="#ffb38a" distance={7} decay={1.5} intensity={0.8} />
      {/* soft light column */}
      <mesh ref={beam} position={[0, 2.6, 0]}>
        <cylinderGeometry args={[0.2, 0.85, 5, 24, 1, true]} />
        <meshBasicMaterial
          color="#ffe1b8"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  )
}
