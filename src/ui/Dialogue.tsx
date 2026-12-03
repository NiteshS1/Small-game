import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { config } from '../config'
import { advanceDialogue, useGame } from '../store'

const CPS = 42 // characters per second

export function DialogueBox() {
  const d = useGame((s) => s.dialogue)
  const line = d ? d.lines[d.index] : null
  const [shown, setShown] = useState(0)
  const btn = useRef<HTMLButtonElement>(null)
  const text = line?.text ?? ''
  const typing = shown < text.length

  useEffect(() => {
    setShown(0)
    if (!text) return
    const start = performance.now()
    let raf = 0
    const tick = () => {
      const n = Math.floor(((performance.now() - start) / 1000) * CPS)
      setShown(Math.min(n, text.length))
      if (n < text.length) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    btn.current?.focus({ preventScroll: true })
    return () => cancelAnimationFrame(raf)
  }, [text, d?.index])

  const next = () => (typing ? setShown(text.length) : advanceDialogue())

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      const k = e.key.toLowerCase()
      if (k === 'e' || k === ' ' || k === 'enter') {
        // a focused button already turns space/enter into a click
        if (k !== 'e' && e.target === btn.current) return
        e.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!d || !line) return null
  const isYou = line.who === 'you'
  const who = line.who === 'you' ? { name: config.herName, color: '#f06c9b', title: '' } : config.characters[line.who]
  const last = d.index === d.lines.length - 1

  return (
    <motion.div
      className="dialogue-wrap"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 30 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
    >
      <button ref={btn} className={`dialogue ${isYou ? 'dialogue-you' : ''}`} onClick={next} aria-live="polite">
        <span className="dialogue-name" style={{ background: who.color }}>
          {who.name}
          {who.title && <small> {who.title}</small>}
        </span>
        <span className="dialogue-text">
          {text.slice(0, shown)}
          <span className="dialogue-ghost" aria-hidden>
            {text.slice(shown)}
          </span>
        </span>
        <span className="dialogue-next" aria-hidden>
          {typing ? '' : last ? '✓' : '▾'}
        </span>
      </button>
    </motion.div>
  )
}
