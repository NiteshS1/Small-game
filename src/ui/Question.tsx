import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import { config } from '../config'
import { setState } from '../store'

type Pos = { x: number; y: number }

export function Question() {
  const noTexts = config.question.noTexts
  const [dodges, setDodges] = useState(0)
  const [pos, setPos] = useState<Pos | null>(null)
  const [from, setFrom] = useState<Pos | null>(null)
  const noRef = useRef<HTMLButtonElement>(null)
  const yesRef = useRef<HTMLButtonElement>(null)

  const surrendered = dodges >= noTexts.length - 1
  const yesScale = Math.min(1 + dodges * 0.14, 2)

  const sayYes = () => setState({ phase: 'yes' })

  const dodge = () => {
    if (surrendered) return
    const btn = noRef.current
    if (!btn) return
    const r = btn.getBoundingClientRect()
    if (!pos) setFrom({ x: r.left, y: r.top })
    const pad = 16
    const maxX = window.innerWidth - r.width - pad
    const maxY = window.innerHeight - r.height - pad
    const yes = yesRef.current?.getBoundingClientRect()
    let next: Pos = { x: pad, y: pad }
    for (let i = 0; i < 20; i++) {
      next = { x: pad + Math.random() * (maxX - pad), y: pad + Math.random() * (maxY - pad) }
      const farFromCursor = Math.hypot(next.x - r.left, next.y - r.top) > 140
      const clearOfYes =
        !yes ||
        next.x + r.width < yes.left - 20 ||
        next.x > yes.right + 20 ||
        next.y + r.height < yes.top - 20 ||
        next.y > yes.bottom + 20
      if (farFromCursor && clearOfYes) break
    }
    setPos(next)
    setDodges((d) => d + 1)
  }

  const noLabel = noTexts[Math.min(dodges, noTexts.length - 1)]

  const noButton = (
    <button
      ref={noRef}
      className={surrendered ? 'btn btn-primary' : 'btn btn-ghost'}
      onPointerEnter={(e) => e.pointerType === 'mouse' && dodge()}
      onPointerDown={(e) => {
        if (e.pointerType !== 'mouse' && !surrendered) {
          e.preventDefault()
          dodge()
        }
      }}
      onClick={() => (surrendered ? sayYes() : dodge())}
    >
      {noLabel}
    </button>
  )

  return (
    <motion.div
      className="question-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
    >
      <motion.div
        className="question-card"
        initial={{ y: 30, scale: 0.94 }}
        animate={{ y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.2 }}
        role="dialog"
        aria-labelledby="q-title"
      >
        <p className="question-to">For {config.herName}</p>
        <h2 id="q-title">{config.question.title}</h2>
        <div className="question-actions">
          <motion.button
            ref={yesRef}
            className="btn btn-yes"
            animate={{ scale: yesScale }}
            transition={{ type: 'spring', stiffness: 260, damping: 14 }}
            whileTap={{ scale: yesScale * 0.94 }}
            onClick={sayYes}
            autoFocus
          >
            {config.question.yes}
          </motion.button>
          {!pos && noButton}
        </div>
      </motion.div>

      {pos && (
        <motion.div
          className="no-runner"
          initial={from ? { left: from.x, top: from.y } : false}
          animate={{ left: pos.x, top: pos.y }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        >
          {noButton}
        </motion.div>
      )}
    </motion.div>
  )
}
