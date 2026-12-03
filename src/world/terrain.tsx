import { useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { getState, isBusy, moveTarget, playerPos } from '../store'
import {
  BRIDGES,
  BRIDGE_HALF_WIDTH,
  ISLAND_LIST,
  coastRadius,
  isClear,
  seeded,
  type Island,
} from './layout'

export const PALETTE = {
  grassBase: '#4c8a5c',
  grassTop: '#7fb877',
  grassTip: '#d6eaa0',
  dirt: '#b98463',
  rock: '#6b4f72',
  rockDeep: '#3f3060',
  plank: '#c98b5e',
  rope: '#f3e6d8',
}

function onGroundDown(e: ThreeEvent<PointerEvent>) {
  if (isBusy(getState())) return
  e.stopPropagation()
  moveTarget.active = true
  moveTarget.x = e.point.x
  moveTarget.z = e.point.z
  moveTarget.setAt = performance.now()
}

/** Grassy top + dirt band + noisy rocky underside for one island. */
function IslandBody({ isl }: { isl: Island }) {
  const { top, dirt, under } = useMemo(() => {
    const SEG = 64
    // top: a fan disc following the coastline
    const top = new THREE.CircleGeometry(1, SEG)
    const p = top.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const y = p.getY(i)
      const r = Math.hypot(x, y)
      if (r < 1e-4) continue
      const a = Math.atan2(-y, x)
      const cr = coastRadius(isl, a)
      p.setXY(i, (x / r) * cr * r, (y / r) * cr * r)
    }
    top.rotateX(-Math.PI / 2)
    top.computeVertexNormals()

    // dirt band: open cylinder following the coastline
    const dirt = new THREE.CylinderGeometry(1, 1, 0.9, SEG, 2, true)
    const dp = dirt.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < dp.count; i++) {
      const x = dp.getX(i)
      const z = dp.getZ(i)
      const y = dp.getY(i)
      const a = Math.atan2(z, x)
      const shrink = y < 0 ? 0.93 : 1
      const cr = coastRadius(isl, a) * shrink
      dp.setXYZ(i, Math.cos(a) * cr, y - 0.45, Math.sin(a) * cr)
    }
    dirt.computeVertexNormals()

    // underside: inverted noisy cone
    const rnd = seeded(isl.seed * 13)
    const under = new THREE.ConeGeometry(1, 1, 22, 6)
    const up = under.attributes.position as THREE.BufferAttribute
    const H = isl.R * 1.05
    const jit = new Map<string, number>()
    for (let i = 0; i < up.count; i++) {
      const x = up.getX(i)
      const z = up.getZ(i)
      const y = up.getY(i) // -0.5 (base) .. 0.5 (tip)
      const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`
      if (!jit.has(key)) jit.set(key, rnd())
      const j = jit.get(key)!
      const a = Math.atan2(z, x)
      const t = 0.5 - y // 1 at base, 0 at tip
      const cr = coastRadius(isl, a) * 0.93 * Math.pow(t, 0.75) * (0.85 + j * 0.3)
      const ny = -0.9 - (1 - t) * H - j * 0.6 * (1 - t)
      under.attributes.position.setXYZ(i, Math.cos(a) * cr, ny, Math.sin(a) * cr)
    }
    under.computeVertexNormals()
    return { top, dirt, under }
  }, [isl])

  return (
    <group position={[isl.x, 0, isl.z]}>
      <mesh geometry={top} receiveShadow onPointerDown={onGroundDown}>
        <meshStandardMaterial color={PALETTE.grassTop} roughness={1} />
      </mesh>
      <mesh geometry={dirt}>
        <meshStandardMaterial color={PALETTE.dirt} flatShading roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={under}>
        <meshStandardMaterial color={PALETTE.rock} flatShading roughness={1} />
      </mesh>
      {/* glowing crystal tip at the very bottom */}
      <mesh position={[0, -0.9 - isl.R * 1.05 - 0.3, 0]} rotation={[Math.PI, 0, 0]}>
        <octahedronGeometry args={[0.45, 0]} />
        <meshStandardMaterial color="#ffd0e0" emissive="#f06c9b" emissiveIntensity={2.2} toneMapped={false} />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------- grass

const grassVertex = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPlayer;
  attribute vec3 aOffset;
  attribute float aScale;
  attribute float aAngle;
  attribute float aShade;
  varying float vH;
  varying float vShade;
  #include <fog_pars_vertex>
  void main() {
    vec3 p = position;
    float h = p.y;
    p.y *= aScale;
    float c = cos(aAngle);
    float s = sin(aAngle);
    p = vec3(p.x * c, p.y, p.x * s);
    vec3 world = p + aOffset;

    float wind = sin(uTime * 1.4 + aOffset.x * 0.32 + aOffset.z * 0.21) * 0.16
               + sin(uTime * 2.9 + aOffset.x * 1.3 + aOffset.z * 0.7) * 0.05;
    world.x += wind * h * h;
    world.z += wind * 0.4 * h * h;

    // part around her feet
    vec2 away = aOffset.xz - uPlayer.xz;
    float d = length(away);
    float push = smoothstep(0.9, 0.0, d) * 0.45;
    world.xz += normalize(away + 0.0001) * push * h * h;
    world.y -= push * 0.35 * h;

    vH = h;
    vShade = aShade;
    vec4 mvPosition = modelViewMatrix * vec4(world, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const grassFragment = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uTop;
  uniform vec3 uTip;
  varying float vH;
  varying float vShade;
  #include <fog_pars_fragment>
  void main() {
    vec3 col = mix(uBase, uTop, smoothstep(0.0, 0.7, vH));
    col = mix(col, uTip, smoothstep(0.6, 1.0, vH) * 0.8);
    col *= 0.82 + vShade * 0.3;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

function bladeGeometry() {
  // 7-vertex tapered blade, y from 0..1, x half width 0.05
  const w = 0.055
  const pts = [
    [-w, 0],
    [w, 0],
    [-w * 0.8, 0.33],
    [w * 0.8, 0.33],
    [-w * 0.5, 0.66],
    [w * 0.5, 0.66],
    [0, 1],
  ]
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, y]) => [x, y, 0]), 3))
  g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6])
  return g
}

export function Grass({ reducedMotion }: { reducedMotion: boolean }) {
  const mat = useRef<THREE.ShaderMaterial>(null)
  const geo = useMemo(() => {
    const g = bladeGeometry()
    const offsets: number[] = []
    const scales: number[] = []
    const angles: number[] = []
    const shades: number[] = []
    for (const isl of ISLAND_LIST) {
      const rnd = seeded(isl.seed * 31)
      const count = Math.round(isl.R * isl.R * 52)
      let placed = 0
      let guard = 0
      while (placed < count && guard++ < count * 4) {
        const a = rnd() * Math.PI * 2
        const d = Math.sqrt(rnd()) * coastRadius(isl, a) * 0.94
        const x = isl.x + Math.cos(a) * d
        const z = isl.z + Math.sin(a) * d
        if (!isClear(x, z, 0.15)) continue
        // keep the very middle of the hub tidy around the gift path
        offsets.push(x, 0, z)
        const edge = d / isl.R
        scales.push((0.28 + rnd() * 0.42) * (edge > 0.85 ? 0.7 : 1))
        angles.push(rnd() * Math.PI)
        shades.push(rnd())
        placed++
      }
    }
    g.setAttribute('aOffset', new THREE.InstancedBufferAttribute(new Float32Array(offsets), 3))
    g.setAttribute('aScale', new THREE.InstancedBufferAttribute(new Float32Array(scales), 1))
    g.setAttribute('aAngle', new THREE.InstancedBufferAttribute(new Float32Array(angles), 1))
    g.setAttribute('aShade', new THREE.InstancedBufferAttribute(new Float32Array(shades), 1))
    g.instanceCount = scales.length
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 60)
    return g
  }, [])

  const uniforms = useMemo(
    () =>
      THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uTime: { value: 0 },
          uPlayer: { value: new THREE.Vector3() },
          uBase: { value: new THREE.Color(PALETTE.grassBase) },
          uTop: { value: new THREE.Color(PALETTE.grassTop) },
          uTip: { value: new THREE.Color(PALETTE.grassTip) },
        },
      ]),
    [],
  )

  useFrame((_, dt) => {
    if (!mat.current) return
    if (!reducedMotion) mat.current.uniforms.uTime.value += dt
    mat.current.uniforms.uPlayer.value.set(playerPos.x, 0, playerPos.z)
  })

  return (
    <mesh geometry={geo} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={grassVertex}
        fragmentShader={grassFragment}
        uniforms={uniforms}
        side={THREE.DoubleSide}
        fog
      />
    </mesh>
  )
}

// ---------------------------------------------------------------- bridges

function BridgeMesh({ ax, az, bx, bz }: { ax: number; az: number; bx: number; bz: number }) {
  const dx = bx - ax
  const dz = bz - az
  // extend a little into each island so there is no gap
  const len = Math.hypot(dx, dz) + 1.4
  const yaw = Math.atan2(dx, dz)
  const cx = (ax + bx) / 2
  const cz = (az + bz) / 2
  const planks = Math.round(len / 0.36)
  const sag = (t: number) => -Math.sin(Math.PI * t) * 0.08
  const posts = [0, 0.5, 1]

  const rnd = useMemo(() => seeded(ax * 3 + bz), [ax, bz])
  const tilts = useMemo(() => Array.from({ length: planks }, () => (rnd() - 0.5) * 0.08), [planks, rnd])

  return (
    <group position={[cx, 0, cz]} rotation={[0, yaw, 0]}>
      {/* invisible walk surface for tap-to-move */}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} onPointerDown={onGroundDown} visible={false}>
        <planeGeometry args={[BRIDGE_HALF_WIDTH * 2, len]} />
        <meshBasicMaterial />
      </mesh>
      {Array.from({ length: planks }, (_, i) => {
        const t = i / (planks - 1)
        return (
          <mesh
            key={i}
            position={[0, 0.03 + sag(t), -len / 2 + t * len]}
            rotation={[0, tilts[i], 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[BRIDGE_HALF_WIDTH * 2 + 0.1, 0.07, 0.3]} />
            <meshStandardMaterial color={i % 3 === 0 ? '#b97c52' : PALETTE.plank} roughness={0.9} />
          </mesh>
        )
      })}
      {[-1, 1].map((side) => (
        <group key={side}>
          {posts.map((t) => (
            <group key={t} position={[side * (BRIDGE_HALF_WIDTH + 0.08), 0, -len / 2 + t * len]}>
              <mesh position={[0, 0.45, 0]} castShadow>
                <cylinderGeometry args={[0.05, 0.06, 0.9, 6]} />
                <meshStandardMaterial color="#7a5243" />
              </mesh>
              {t !== 0.5 && (
                <mesh position={[0, 0.95, 0]}>
                  <sphereGeometry args={[0.07, 10, 10]} />
                  <meshStandardMaterial color="#fff1c4" emissive="#ffc876" emissiveIntensity={3} toneMapped={false} />
                </mesh>
              )}
            </group>
          ))}
          {/* rope rail */}
          <mesh position={[side * (BRIDGE_HALF_WIDTH + 0.08), 0.78, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, len, 5]} />
            <meshStandardMaterial color={PALETTE.rope} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function Terrain({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <group>
      {ISLAND_LIST.map((isl) => (
        <IslandBody key={isl.id} isl={isl} />
      ))}
      {BRIDGES.map((b) => (
        <BridgeMesh key={b.to} {...b} />
      ))}
      <Grass reducedMotion={reducedMotion} />
    </group>
  )
}
