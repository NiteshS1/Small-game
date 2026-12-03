import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { config } from '../config'
import { getState, isBusy, moveTarget, playerPos, setState, showToast, teleport, warmth } from '../store'
import { INTERACTABLES as INTERACTABLES_LIST, interact } from './interactables'
import { getHeartGeometry } from './heart'
import { objectives } from './quests'
import {
  COLLIDERS,
  PLAYER_RADIUS,
  PLAYER_START,
  SPOTS,
  islandAt,
  isWalkable,
} from './layout'

const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']
const keys = new Set<string>()


function useKeyboard() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (MOVE_KEYS.includes(k)) {
        keys.add(k)
        moveTarget.active = false
        if (k.startsWith('arrow')) e.preventDefault()
      } else if (k === 'j' && !e.repeat && !isBusy()) {
        setState({ journalOpen: true })
      } else if ((k === 'e' || k === ' ' || k === 'enter') && !e.repeat) {
        const tag = (e.target as HTMLElement | null)?.tagName
        if (tag === 'BUTTON' && k !== 'e') return // let focused buttons handle space/enter
        if (getState().nearby && !isBusy()) {
          e.preventDefault()
          interact()
        }
      }
    }
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase())
    const clear = () => keys.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [])
}

const SPEED = 4.2
const CAM_OFFSET = new THREE.Vector3(0, 5.6, 7.8)
const FINALE_OFFSET = new THREE.Vector3(0, 3.2, 6.0)
const TALK_OFFSET = new THREE.Vector3(0.6, 3.4, 5.6)

function tryMove(x: number, z: number, nx: number, nz: number) {
  for (const c of COLLIDERS) {
    const ox = nx - c.x
    const oz = nz - c.z
    const d = Math.hypot(ox, oz)
    const min = c.r + PLAYER_RADIUS
    if (d < min && d > 1e-4) {
      nx = c.x + (ox / d) * min
      nz = c.z + (oz / d) * min
    }
  }
  if (isWalkable(nx, nz)) return [nx, nz]
  // slide along edges
  if (isWalkable(nx, z)) return [nx, z]
  if (isWalkable(x, nz)) return [x, nz]
  return [x, z]
}

export function Player() {
  useKeyboard()
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const marker = useRef<THREE.Mesh>(null)
  const sun = useRef<THREE.DirectionalLight>(null)
  const heart = useMemo(() => getHeartGeometry(), [])
  const vel = useRef(0)
  const lookAt = useMemo(() => new THREE.Vector3(PLAYER_START.x, 0.6, PLAYER_START.z), [])
  const camTarget = useMemo(() => new THREE.Vector3(), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const visited = useRef(new Set<string>())
  const lastZone = useRef<string | null>(null)
  const scene = useThree((s) => s.scene)

  useEffect(() => {
    playerPos.x = PLAYER_START.x
    playerPos.z = PLAYER_START.z
    if (sun.current) scene.add(sun.current.target)
  }, [scene])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const g = root.current
    const b = body.current
    if (!g || !b) return
    const s = getState()
    const canMove = !isBusy(s)
    if (teleport.to) {
      g.position.set(teleport.to.x, 0, teleport.to.z)
      state.camera.position.set(teleport.to.x, 5.6, teleport.to.z + 7.8)
      lookAt.set(teleport.to.x, 0.7, teleport.to.z)
      teleport.to = null
    }

    // ---- input → direction
    let dx = 0
    let dz = 0
    if (canMove) {
      if (keys.has('w') || keys.has('arrowup')) dz -= 1
      if (keys.has('s') || keys.has('arrowdown')) dz += 1
      if (keys.has('a') || keys.has('arrowleft')) dx -= 1
      if (keys.has('d') || keys.has('arrowright')) dx += 1
      if (dx === 0 && dz === 0 && moveTarget.active) {
        const tx = moveTarget.x - g.position.x
        const tz = moveTarget.z - g.position.z
        const d = Math.hypot(tx, tz)
        if (d < 0.15) moveTarget.active = false
        else {
          dx = tx / d
          dz = tz / d
        }
      }
    } else {
      moveTarget.active = false
      keys.clear()
    }
    const len = Math.hypot(dx, dz)
    const moving = len > 0
    if (moving) {
      dx /= len
      dz /= len
    }
    vel.current = THREE.MathUtils.damp(vel.current, moving ? SPEED : 0, 12, dt)

    if (moving && vel.current > 0.01) {
      const px = g.position.x
      const pz = g.position.z
      const [nx, nz] = tryMove(px, pz, px + dx * vel.current * dt, pz + dz * vel.current * dt)
      // stuck against an edge while tap-walking: give up on that target
      if (moveTarget.active && Math.hypot(nx - px, nz - pz) < 1e-4) moveTarget.active = false
      g.position.x = nx
      g.position.z = nz
      const yaw = Math.atan2(dx, dz)
      let diff = yaw - g.rotation.y
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      g.rotation.y += diff * Math.min(1, dt * 12)
    }
    playerPos.x = g.position.x
    playerPos.z = g.position.z

    // ---- squash + hop
    const t = state.clock.elapsedTime
    const walk = Math.min(1, vel.current / SPEED)
    b.position.y = Math.abs(Math.sin(t * 12)) * 0.15 * walk + Math.sin(t * 2) * 0.02 * (1 - walk)
    const squash = 1 + Math.sin(t * 24) * 0.05 * walk + Math.sin(t * 2) * 0.015
    b.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash))

    // ---- tap marker
    if (marker.current) {
      marker.current.visible = moveTarget.active
      if (moveTarget.active) {
        marker.current.position.set(moveTarget.x, 0.04, moveTarget.z)
        marker.current.scale.setScalar(0.6 + Math.sin((performance.now() - moveTarget.setAt) / 160) * 0.08)
      }
    }

    // ---- shadows follow her around the archipelago
    if (sun.current) {
      sun.current.position.set(g.position.x - 8, 14, g.position.z + 6)
      sun.current.target.position.set(g.position.x, 0, g.position.z)
    }

    // ---- camera
    const finale = s.phase === 'opening' || s.phase === 'question' || s.phase === 'yes'
    if (finale) {
      camTarget.set(SPOTS.gift.x, 0.9, SPOTS.gift.z)
      lookAt.lerp(camTarget, 1 - Math.exp(-dt * 2))
      tmp.copy(camTarget).add(FINALE_OFFSET)
      state.camera.position.lerp(tmp, 1 - Math.exp(-dt * 1.6))
    } else {
      // in a conversation, frame both of them a little closer
      const speaker = s.dialogue?.lines.find((l) => l.who !== 'you')?.who
      const npc = speaker && speaker !== 'you' ? SPOTS[speaker] : null
      if (npc) {
        camTarget.set((g.position.x + npc.x) / 2, 0.8, (g.position.z + npc.z) / 2)
        lookAt.lerp(camTarget, 1 - Math.exp(-dt * 3))
        tmp.copy(camTarget).add(TALK_OFFSET)
        state.camera.position.lerp(tmp, 1 - Math.exp(-dt * 2))
      } else {
        camTarget.set(g.position.x, 0.7, g.position.z)
        lookAt.lerp(camTarget, 1 - Math.exp(-dt * 5))
        tmp.copy(camTarget).add(CAM_OFFSET)
        state.camera.position.lerp(tmp, 1 - Math.exp(-dt * 2.6))
      }
    }
    state.camera.lookAt(lookAt)

    if (s.phase !== 'world') return

    // ---- heart compass: closeness to the nearest thing left to do
    let best = Infinity
    for (const p of objectives(s)) best = Math.min(best, Math.hypot(g.position.x - p.x, g.position.z - p.z))
    const w = best === Infinity ? 0 : Math.max(0, 1 - best / 16)
    warmth.value = THREE.MathUtils.damp(warmth.value, w, 3, dt)

    // ---- zones: title card + first-visit hint
    const isl = islandAt(g.position.x, g.position.z)
    const zoneId = isl?.id ?? null
    if (zoneId !== lastZone.current) {
      lastZone.current = zoneId
      if (zoneId) {
        const info = config.islands[zoneId]
        setState({ zone: info.name })
        if (!visited.current.has(zoneId)) {
          visited.current.add(zoneId)
          setTimeout(() => showToast(info.hint, 4200), 1400)
        }
      }
    }

    // ---- what can she interact with?
    if (isBusy(s)) return
    let near: { id: string; label: string } | null = null
    let nd = Infinity
    for (const it of INTERACTABLES_LIST) {
      const d = Math.hypot(g.position.x - it.x, g.position.z - it.z)
      if (d > it.r || d > nd) continue
      const label = it.label(s)
      if (!label) continue
      near = { id: it.id, label }
      nd = d
    }
    const cur = s.nearby
    if (near?.id !== cur?.id || near?.label !== cur?.label) setState({ nearby: near })
  })

  return (
    <>
      <directionalLight
        ref={sun}
        intensity={2.0}
        color="#ffc9a3"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <group ref={root} position={[PLAYER_START.x, 0, PLAYER_START.z]}>
        <group ref={body}>
          <mesh position={[0, 0.42, 0]} castShadow>
            <sphereGeometry args={[0.4, 28, 22]} />
            <meshStandardMaterial color="#fff0f3" roughness={0.55} emissive="#ffd0e0" emissiveIntensity={0.12} />
          </mesh>
          {[-0.2, 0.2].map((ex) => (
            <mesh key={ex} position={[ex, 0.8, -0.02]} rotation={[0, 0, ex * -1.4]} castShadow>
              <sphereGeometry args={[0.12, 14, 12]} />
              <meshStandardMaterial color="#fff0f3" roughness={0.55} />
            </mesh>
          ))}
          {[-0.2, 0.2].map((ex) => (
            <mesh key={`in${ex}`} position={[ex * 1.02, 0.81, 0.06]} rotation={[0, 0, ex * -1.4]}>
              <sphereGeometry args={[0.065, 10, 8]} />
              <meshStandardMaterial color="#f7a8c4" />
            </mesh>
          ))}
          {[-0.13, 0.13].map((ex) => (
            <mesh key={ex} position={[ex, 0.5, 0.36]}>
              <sphereGeometry args={[0.045, 10, 10]} />
              <meshStandardMaterial color="#2a1f4a" roughness={0.3} />
            </mesh>
          ))}
          {[-0.22, 0.22].map((ex) => (
            <mesh key={ex} position={[ex, 0.41, 0.335]} rotation={[0, ex * 1.5, 0]}>
              <circleGeometry args={[0.06, 14]} />
              <meshBasicMaterial color="#f7a8c4" transparent opacity={0.9} />
            </mesh>
          ))}
          {/* little feet */}
          {[-0.15, 0.15].map((fx) => (
            <mesh key={`f${fx}`} position={[fx, 0.06, 0.08]} scale={[1, 0.6, 1.3]}>
              <sphereGeometry args={[0.1, 10, 8]} />
              <meshStandardMaterial color="#ffe1e8" />
            </mesh>
          ))}
          {/* scarf */}
          <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.33, 0.06, 8, 24]} />
            <meshStandardMaterial color="#f06c9b" />
          </mesh>
          <mesh geometry={heart} position={[0, 0.62, 0.38]} scale={0.1} rotation={[-0.3, 0, 0]}>
            <meshStandardMaterial color="#f06c9b" emissive="#f06c9b" emissiveIntensity={0.8} toneMapped={false} />
          </mesh>
        </group>
      </group>
      <mesh ref={marker} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.18, 0.26, 24]} />
        <meshBasicMaterial color="#fff4ea" transparent opacity={0.8} depthWrite={false} />
      </mesh>
    </>
  )
}
