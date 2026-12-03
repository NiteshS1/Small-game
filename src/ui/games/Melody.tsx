import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { config } from '../../config'
import { winMinigame } from '../../world/quests'
import { GameFrame } from './GameFrame'

const PADS = [
  { color: '#ff7eb3', freq: 523.25 }, // C5
  { color: '#ffc94d', freq: 659.25 }, // E5
  { color: '#5fb8ff', freq: 783.99 }, // G5
  { color: '#8be08b', freq: 1046.5 }, // C6
]
const ROUNDS = [3, 4, 5]

let audioCtx: AudioContext | null = null
function tone(freq: number, dur = 0.35) {
  try {
    audioCtx ??= new AudioContext()
    const ctx = audioCtx
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'triangle'
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur)
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + dur + 0.05)
  } catch {
    /* audio is optional */
  }
}

/** Simon-says on Bao's singing lily pads, with real tones. */
export function Melody() {
  const [round, setRound] = useState(0)
  const [seq] = useState<number[]>(() => Array.from({ length: 5 }, () => Math.floor(Math.random() * 4)))
  const [mode, setMode] = useState<'listen' | 'play' | 'oops' | 'won'>('listen')
  const [lit, setLit] = useState<number | null>(null)
  const [pos, setPos] = useState(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }

  const playback = useCallback(
    (r: number) => {
      clear()
      setMode('listen')
      setPos(0)
      const n = ROUNDS[r]
      for (let i = 0; i < n; i++) {
        timers.current.push(
          setTimeout(() => {
            setLit(seq[i])
            tone(PADS[seq[i]].freq)
          }, 700 + i * 620),
          setTimeout(() => setLit(null), 700 + i * 620 + 380),
        )
      }
      timers.current.push(setTimeout(() => setMode('play'), 700 + n * 620))
    },
    [seq],
  )

  useEffect(() => {
    playback(round)
    return clear
  }, [round, playback])

  const press = (k: number) => {
    if (mode !== 'play') return
    tone(PADS[k].freq)
    setLit(k)
    timers.current.push(setTimeout(() => setLit(null), 200))
    if (k !== seq[pos]) {
      setMode('oops')
      timers.current.push(setTimeout(() => playback(round), 1500))
      return
    }
    const next = pos + 1
    if (next >= ROUNDS[round]) {
      if (round + 1 >= ROUNDS.length) {
        setMode('won')
        timers.current.push(setTimeout(() => winMinigame('melody'), 1000))
      } else {
        setMode('listen')
        timers.current.push(setTimeout(() => setRound(round + 1), 700))
      }
    } else setPos(next)
  }

  const status = mode === 'listen' ? config.melody.listen : mode === 'play' ? config.melody.yourTurn : mode === 'oops' ? config.melody.oops : '🎶'

  return (
    <GameFrame title={config.melody.title} accent={config.characters.bao.color} progress={`Round ${Math.min(round + 1, ROUNDS.length)} / ${ROUNDS.length}`}>
      <p className={`game-msg ${mode === 'oops' ? 'no' : mode === 'won' ? 'ok' : ''}`} aria-live="polite">
        {status}
      </p>
      <div className="pads">
        {PADS.map((p, k) => (
          <motion.button
            key={k}
            className="pad"
            style={{ ['--pad' as string]: p.color }}
            data-lit={lit === k}
            disabled={mode !== 'play'}
            onClick={() => press(k)}
            whileTap={{ scale: 0.92 }}
            animate={lit === k ? { scale: 1.08 } : { scale: 1 }}
            aria-label={`Lily pad ${k + 1}`}
          >
            <svg viewBox="0 0 40 40" aria-hidden>
              <path d="M20 4 A16 16 0 1 0 34 12 L20 20 Z" />
            </svg>
          </motion.button>
        ))}
      </div>
      <p className="pads-dots" aria-hidden>
        {Array.from({ length: ROUNDS[Math.min(round, ROUNDS.length - 1)] }, (_, i) => (
          <span key={i} data-on={mode === 'play' && i < pos} />
        ))}
      </p>
    </GameFrame>
  )
}
