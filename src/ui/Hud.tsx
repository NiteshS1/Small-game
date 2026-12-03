import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { config } from '../config'
import { LETTER_COUNT, allCollected, setState, useGame, warmth } from '../store'
import { interact } from '../world/interactables'

function EnvelopeIcon({ found, index }: { found: boolean; index: number }) {
  return (
    <motion.svg
      viewBox="0 0 28 20"
      className={found ? 'env env-found' : 'env'}
      aria-label={`Letter ${index + 1} ${found ? 'found' : 'not found yet'}`}
      role="img"
      animate={found ? { y: [0, -8, 0], rotate: [0, -10, 0] } : undefined}
      transition={{ duration: 0.6 }}
    >
      <rect x="1" y="1" width="26" height="18" rx="3" />
      <path d="M2 3 L14 11 L26 3" />
    </motion.svg>
  )
}

const WARMTH_WORDS = ['Cold', 'Warm', 'Warmer', 'Very close']

/** A heart that beats faster the closer she is to a hidden letter. */
function HeartCompass({ done }: { done: boolean }) {
  const heart = useRef<SVGSVGElement>(null)
  const glow = useRef<HTMLDivElement>(null)
  const [word, setWord] = useState(0)

  useEffect(() => {
    let raf = 0
    let phase = 0
    let prev = performance.now()
    let lastWord = -1
    const loop = (now: number) => {
      const dt = (now - prev) / 1000
      prev = now
      const w = done ? 0.15 : warmth.value
      const bpm = 50 + w * 110
      phase += dt * (bpm / 60)
      const p = phase % 1
      // lub-dub
      const beat = Math.max(0, Math.sin(p * Math.PI * 2) ** 12) + Math.max(0, Math.sin((p - 0.18) * Math.PI * 2) ** 12) * 0.6
      const s = 1 + beat * (0.12 + w * 0.2)
      if (heart.current) heart.current.style.transform = `scale(${s})`
      if (glow.current) glow.current.style.opacity = String(0.15 + w * 0.85 * (0.6 + beat * 0.4))
      const bucket = w < 0.3 ? 0 : w < 0.55 ? 1 : w < 0.78 ? 2 : 3
      if (bucket !== lastWord) {
        lastWord = bucket
        setWord(bucket)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [done])

  return (
    <div className="compass" aria-hidden={done}>
      <div ref={glow} className="compass-glow" />
      <svg ref={heart} viewBox="0 0 32 32" className="compass-heart">
        <path d="M16 28s-11-6.6-11-14.2C5 9.4 8.2 6.5 11.6 6.5c2 0 3.6 1 4.4 2.6.8-1.6 2.4-2.6 4.4-2.6 3.4 0 6.6 2.9 6.6 7.3C27 21.4 16 28 16 28z" />
      </svg>
      {!done && <span className="compass-word">{WARMTH_WORDS[word]}</span>}
    </div>
  )
}

function ZoneTitle() {
  const zone = useGame((s) => s.zone)
  const [shown, setShown] = useState<string | null>(null)
  useEffect(() => {
    if (!zone) return
    setShown(zone)
    const t = setTimeout(() => setShown(null), 2600)
    return () => clearTimeout(t)
  }, [zone])
  return (
    <AnimatePresence>
      {shown && (
        <motion.h2
          key={shown}
          className="zone-title"
          initial={{ opacity: 0, y: 14, letterSpacing: '0.2em', filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, letterSpacing: '0.02em', filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        >
          {shown}
        </motion.h2>
      )}
    </AnimatePresence>
  )
}

export function Hud({ musicOn, onToggleMusic }: { musicOn: boolean; onToggleMusic?: () => void }) {
  const collected = useGame((s) => s.collected)
  const toast = useGame((s) => s.toast)
  const nearby = useGame((s) => s.nearby)
  const done = useGame((s) => allCollected(s))
  const hasFish = useGame((s) => s.hasFish)
  const busy = useGame((s) => s.dialogue !== null)

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="hud-letters">
          {Array.from({ length: LETTER_COUNT }, (_, i) => (
            <EnvelopeIcon key={i} index={i} found={collected.includes(i)} />
          ))}
        </div>
        <p className="hud-goal" aria-live="polite">
          {done ? config.hud.allFound : `${collected.length} of ${LETTER_COUNT} letters found`}
        </p>
      </div>

      <HeartCompass done={done} />
      <ZoneTitle />

      <div className="hud-right">
        <button className="notebook-btn" onClick={() => setState({ journalOpen: true })} aria-label="Open Pip's notebook">
          <svg viewBox="0 0 24 24" aria-hidden>
            <rect x="4" y="3" width="15" height="18" rx="2" />
            <path d="M8 3v18M11 8h5M11 12h5" />
          </svg>
          <span>Notebook</span>
        </button>
        {hasFish && (
          <span className="bag" title="A fresh fish">
            🐟
          </span>
        )}
        {onToggleMusic && (
          <button className="music-btn" onClick={onToggleMusic} aria-label={musicOn ? 'Pause music' : 'Play music'}>
            {musicOn ? 'Music on' : 'Music off'}
          </button>
        )}
      </div>

      <AnimatePresence>
        {toast && (
          <motion.p
            key={toast}
            className="toast"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            role="status"
          >
            {toast}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {nearby && (
          <motion.button
            key={nearby.id + nearby.label}
            className="interact-btn"
            onClick={interact}
            initial={{ opacity: 0, y: 16, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
          >
            <kbd>E</kbd>
            {nearby.label}
          </motion.button>
        )}
      </AnimatePresence>

      {!nearby && !busy && <p className="hud-controls">{config.hud.controls}</p>}
    </div>
  )
}
