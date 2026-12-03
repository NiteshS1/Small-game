import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { config } from '../config'
import { setState } from '../store'
import { winMinigame } from '../world/quests'

/** Points of a heart outline (viewBox 0..100), in the order to connect them. */
const HEART: [number, number][] = [
  [50, 30],
  [62, 16],
  [80, 14],
  [91, 30],
  [86, 50],
  [68, 70],
  [50, 86],
  [32, 70],
  [14, 50],
  [9, 30],
  [20, 14],
  [38, 16],
]

export function StarGame() {
  const [next, setNext] = useState(0)
  const [miss, setMiss] = useState<number | null>(null)
  const done = next >= HEART.length
  const background = useMemo(
    () => Array.from({ length: 70 }, () => ({ x: Math.random() * 100, y: Math.random() * 100, r: Math.random() * 0.5 + 0.15, d: Math.random() * 3 })),
    [],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setState({ minigame: null })
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => winMinigame('stars'), 2200)
    return () => clearTimeout(t)
  }, [done])

  const click = (i: number) => {
    if (done) return
    if (i === next) setNext(next + 1)
    else {
      setMiss(i)
      setTimeout(() => setMiss(null), 400)
    }
  }

  const path = HEART.slice(0, next)
    .map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`)
    .join(' ')

  return (
    <motion.div className="stargame" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="stargame-lens">
        <p className="stargame-title">{done ? config.starGame.done : config.starGame.title}</p>
        <svg viewBox="0 0 100 100" className="stargame-sky" role="group" aria-label="Constellation">
          {background.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} className="bg-star" style={{ animationDelay: `${s.d}s` }} />
          ))}
          <path d={path + (done ? ' Z' : '')} className={done ? 'const-line const-done' : 'const-line'} />
          {done && <path d={path + ' Z'} className="const-fill" />}
          {HEART.map(([x, y], i) => {
            const lit = i < next
            const isNext = i === next
            return (
              <g key={i}>
                <circle
                  cx={x}
                  cy={y}
                  r={6}
                  className="star-hit"
                  onClick={() => click(i)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Star ${i + 1}`}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && click(i)}
                />
                <circle
                  cx={x}
                  cy={y}
                  r={lit ? 2.2 : isNext ? 2 : 1.6}
                  className={`star ${lit ? 'star-lit' : ''} ${isNext ? 'star-next' : ''} ${miss === i ? 'star-miss' : ''}`}
                />
                {!lit && !done && (
                  <text x={x + 3} y={y - 3} className="star-num">
                    {i + 1}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
      {!done && (
        <button className="btn btn-ghost-light" onClick={() => setState({ minigame: null })}>
          Step away from the telescope
        </button>
      )}
    </motion.div>
  )
}
