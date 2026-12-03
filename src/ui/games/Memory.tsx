import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { config } from '../../config'
import { winMinigame } from '../../world/quests'
import { GameFrame } from './GameFrame'

/** Six cookie designs, drawn as tiny SVGs. */
const COOKIES: ReactNode[] = [
  // choc chip
  <g key="c">
    <circle cx="20" cy="20" r="15" fill="#d9a066" />
    {[
      [14, 14],
      [24, 12],
      [26, 23],
      [15, 25],
      [20, 19],
    ].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="2.2" fill="#5c3b33" />
    ))}
  </g>,
  // heart
  <path key="h" d="M20 33s-13-7.8-13-16.8C7 11 10.8 7.6 14.8 7.6c2.4 0 4.2 1.2 5.2 3 1-1.8 2.8-3 5.2-3 4 0 7.8 3.4 7.8 8.6C33 25.2 20 33 20 33z" fill="#f06c9b" stroke="#fff4ea" strokeWidth="2" />,
  // star
  <path key="s" d="M20 5l4.4 9.6 10.6 1.2-7.9 7.1 2.2 10.4L20 28l-9.3 5.3 2.2-10.4L5 15.8l10.6-1.2z" fill="#ffc94d" stroke="#d9843f" strokeWidth="1.5" />,
  // macaron
  <g key="m">
    <ellipse cx="20" cy="14" rx="14" ry="6" fill="#c9b6ff" />
    <rect x="7" y="17" width="26" height="5" rx="2.5" fill="#fff4ea" />
    <ellipse cx="20" cy="26" rx="14" ry="6" fill="#c9b6ff" />
  </g>,
  // donut
  <g key="d">
    <circle cx="20" cy="20" r="15" fill="#d9a066" />
    <circle cx="20" cy="20" r="13" fill="#ffd0e0" />
    <circle cx="20" cy="20" r="5" fill="var(--card-bg)" />
    {[
      [12, 13, 0.5],
      [27, 15, -0.4],
      [26, 27, 0.9],
      [13, 26, -0.8],
    ].map(([x, y, r], i) => (
      <rect key={i} x={x} y={y} width="4" height="1.6" rx="0.8" fill={['#5fb8ff', '#8be08b', '#ffc94d', '#f06c9b'][i]} transform={`rotate(${r * 60} ${x} ${y})`} />
    ))}
  </g>,
  // gingerbread
  <g key="g">
    <circle cx="20" cy="11" r="6" fill="#c98b5e" />
    <path d="M12 18h16l3 6-5 1 1 9h-5l-2-6-2 6h-5l1-9-5-1z" fill="#c98b5e" />
    <circle cx="18" cy="10" r="1" fill="#2a1f4a" />
    <circle cx="22" cy="10" r="1" fill="#2a1f4a" />
    <path d="M17.5 13q2.5 2 5 0" stroke="#fff4ea" strokeWidth="1" fill="none" />
    <circle cx="20" cy="22" r="1.2" fill="#f06c9b" />
    <circle cx="20" cy="26" r="1.2" fill="#8be08b" />
  </g>,
]

function shuffle<T>(a: T[]) {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

export function Memory() {
  const deck = useMemo(() => shuffle([0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]), [])
  const [open, setOpen] = useState<number[]>([])
  const [matched, setMatched] = useState<number[]>([])
  const [moves, setMoves] = useState(0)

  useEffect(() => {
    if (open.length !== 2) return
    const [a, b] = open
    const t = setTimeout(
      () => {
        if (deck[a] === deck[b]) setMatched((m) => [...m, a, b])
        setOpen([])
      },
      deck[a] === deck[b] ? 350 : 800,
    )
    return () => clearTimeout(t)
  }, [open, deck])

  useEffect(() => {
    if (matched.length === deck.length) {
      const t = setTimeout(() => winMinigame('memory'), 900)
      return () => clearTimeout(t)
    }
  }, [matched, deck.length])

  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || matched.includes(i)) return
    if (open.length === 1) setMoves((m) => m + 1)
    setOpen([...open, i])
  }

  return (
    <GameFrame title={config.memory.title} accent={config.characters.waddles.color} progress={`${matched.length / 2} of 6 pairs, ${moves} tries`}>
      <div className="memory">
        {deck.map((c, i) => {
          const face = open.includes(i) || matched.includes(i)
          return (
            <motion.button
              key={i}
              className={`mcard ${matched.includes(i) ? 'mcard-done' : ''}`}
              onClick={() => flip(i)}
              animate={{ rotateY: face ? 180 : 0 }}
              transition={{ duration: 0.35 }}
              aria-label={face ? 'Cookie card' : `Card ${i + 1}, face down`}
            >
              <span className="mcard-back" aria-hidden>
                <svg viewBox="0 0 40 40">
                  <path d="M20 30s-8-4.8-8-10.4C12 16.6 14.3 14.6 16.8 14.6c1.4 0 2.6.7 3.2 1.8.6-1.1 1.8-1.8 3.2-1.8 2.5 0 4.8 2 4.8 5C28 25.2 20 30 20 30z" fill="currentColor" />
                </svg>
              </span>
              <span className="mcard-face" aria-hidden>
                <svg viewBox="0 0 40 40">{COOKIES[c]}</svg>
              </span>
            </motion.button>
          )
        })}
      </div>
    </GameFrame>
  )
}
