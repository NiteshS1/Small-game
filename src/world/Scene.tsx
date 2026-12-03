import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Sparkles, Stars } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { Terrain } from './terrain'
import { CloudSea, DistantIslets, Moon, SkyDome } from './Sky'
import { CookieCliff, Grove, Hub, Lake, LanternGarden, Meadow, MelodyCove, StarLookout } from './zones'
import { GiftBox } from './GiftBox'
import { Player } from './Player'
import { ISLAND_LIST } from './layout'

/** Tells the page once the first few frames (and their shaders) are done. */
function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0)
  useFrame(() => {
    frames.current += 1
    if (frames.current === 4) onReady()
  })
  return null
}

export default function Scene({ reducedMotion, onReady }: { reducedMotion: boolean; onReady: () => void }) {
  return (
    <Canvas
      className="world-canvas"
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, 2]}
      gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      camera={{ position: [0, 22, 34], fov: 48, near: 0.1, far: 400 }}
    >
      <fog attach="fog" args={['#6b4f8f', 18, 62]} />
      <SkyDome />
      <Moon />
      <hemisphereLight args={['#ffd9c2', '#4a3a6a', 1.15]} />
      <directionalLight position={[14, 6, -10]} intensity={0.6} color="#c9b6ff" />

      <Stars radius={110} depth={40} count={reducedMotion ? 1200 : 3000} factor={4} saturation={0.5} fade speed={reducedMotion ? 0 : 0.5} />
      {ISLAND_LIST.map((isl) => (
        <Sparkles
          key={isl.id}
          count={36}
          scale={[isl.R * 1.8, 3, isl.R * 1.8]}
          position={[isl.x, 1.6, isl.z]}
          size={5}
          speed={reducedMotion ? 0 : 0.3}
          color="#ffd37a"
          opacity={1}
        />
      ))}

      <Terrain reducedMotion={reducedMotion} />
      <Hub />
      <Grove />
      <Lake />
      <Meadow />
      <LanternGarden />
      <StarLookout />
      <MelodyCove />
      <CookieCliff />
      <GiftBox />
      <Player />

      <ReadySignal onReady={onReady} />
      <CloudSea />
      <DistantIslets />

      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.82} luminanceSmoothing={0.2} radius={0.7} />
        <Vignette eskil={false} offset={0.22} darkness={0.62} />
      </EffectComposer>
    </Canvas>
  )
}
