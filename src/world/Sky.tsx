import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { seeded } from './layout'

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const skyFragment = /* glsl */ `
  varying vec3 vDir;
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uBelow;
  void main() {
    float y = vDir.y;
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, y));
    col = mix(col, uZenith, smoothstep(0.25, 0.85, y));
    col = mix(col, uBelow, smoothstep(0.0, -0.45, y));
    // warm glow on the side the light comes from
    float glow = pow(max(0.0, dot(vDir, normalize(vec3(-0.6, 0.05, -0.8)))), 6.0);
    col += vec3(1.0, 0.6, 0.45) * glow * 0.35;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

export function SkyDome() {
  const uniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color('#140d33') },
      uMid: { value: new THREE.Color('#3d2a6e') },
      uHorizon: { value: new THREE.Color('#f39aa8') },
      uBelow: { value: new THREE.Color('#6a4f8f') },
    }),
    [],
  )
  return (
    <mesh scale={160} renderOrder={-1}>
      <sphereGeometry args={[1, 48, 24]} />
      <shaderMaterial
        vertexShader={skyVertex}
        fragmentShader={skyFragment}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  )
}

export function Moon() {
  return (
    <group position={[-55, 38, -110]}>
      <mesh>
        <sphereGeometry args={[7, 32, 32]} />
        <meshBasicMaterial color={[2.2, 2.0, 1.7]} toneMapped={false} fog={false} />
      </mesh>
      {/* crater shading */}
      {[
        [-2, 1.5, 6.3, 1.4],
        [2.2, -1.2, 6.4, 1.0],
        [0.6, 2.8, 6.2, 0.7],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <circleGeometry args={[r, 20]} />
          <meshBasicMaterial color={[1.6, 1.35, 1.3]} toneMapped={false} fog={false} />
        </mesh>
      ))}
    </group>
  )
}

/** A soft sea of clouds below the islands, slowly turning. */
export function CloudSea() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const group = useRef<THREE.Group>(null)
  const puffs = useMemo(() => {
    const r = seeded(42)
    const out: { x: number; y: number; z: number; s: number }[] = []
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2
      const d = 8 + r() * 55
      const cx = Math.cos(a) * d
      const cz = Math.sin(a) * d
      const cy = -13 - r() * 6
      const n = 3 + Math.floor(r() * 3)
      for (let j = 0; j < n; j++) {
        out.push({ x: cx + (r() - 0.5) * 6, y: cy + r() * 1.5, z: cz + (r() - 0.5) * 4, s: 1.6 + r() * 2.2 })
      }
    }
    return out
  }, [])

  const onMount = (mesh: THREE.InstancedMesh | null) => {
    ref.current = mesh
    if (!mesh) return
    const m = new THREE.Object3D()
    const r = seeded(9)
    puffs.forEach((p, i) => {
      m.position.set(p.x, p.y, p.z)
      m.scale.set(p.s * 1.3, p.s * 0.7, p.s)
      m.rotation.set(r(), r(), r())
      m.updateMatrix()
      mesh.setMatrixAt(i, m.matrix)
      mesh.setColorAt(i, new THREE.Color().setHSL(0.93 + r() * 0.06, 0.6, 0.78 + r() * 0.1))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }

  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.006
  })

  return (
    <group ref={group}>
      <instancedMesh ref={onMount} args={[undefined, undefined, puffs.length]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial flatShading roughness={1} emissive="#5a3f7a" emissiveIntensity={0.25} />
      </instancedMesh>
    </group>
  )
}

/** Tiny far-away islets for depth. */
export function DistantIslets() {
  const group = useRef<THREE.Group>(null)
  const islets = useMemo(
    () => [
      { p: [-48, -4, -40], s: 2.2, c: '#9e86c9' },
      { p: [46, 2, -52], s: 2.8, c: '#8b74b8' },
      { p: [52, -6, 22], s: 1.6, c: '#b49ad6' },
      { p: [-54, 3, 16], s: 1.9, c: '#a58ccc' },
      { p: [8, -2, -62], s: 3.2, c: '#7e68a8' },
      { p: [-22, 6, 48], s: 1.4, c: '#a58ccc' },
    ],
    [],
  )
  useFrame(({ clock }) => {
    group.current?.children.forEach((c, i) => {
      c.position.y = islets[i].p[1] + Math.sin(clock.elapsedTime * 0.3 + i * 1.7) * 0.8
    })
  })
  return (
    <group ref={group}>
      {islets.map((it, i) => (
        <group key={i} position={it.p as [number, number, number]} scale={it.s}>
          <mesh>
            <cylinderGeometry args={[1.6, 1.4, 0.4, 9]} />
            <meshStandardMaterial color="#8fbf88" flatShading />
          </mesh>
          <mesh position={[0, -1.4, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[1.4, 2.6, 7]} />
            <meshStandardMaterial color={it.c} flatShading />
          </mesh>
          <mesh position={[0.4, 0.7, 0]}>
            <coneGeometry args={[0.4, 1.0, 6]} />
            <meshStandardMaterial color="#5e9e6a" flatShading />
          </mesh>
          {i % 2 === 0 && (
            <mesh position={[-0.5, 0.45, 0.3]}>
              <sphereGeometry args={[0.12, 8, 8]} />
              <meshBasicMaterial color={[2, 1.6, 1]} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}
