import { useEffect, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { setState } from '../../store'

/** Shared card for every mini-game: title, progress, a way out. */
export function GameFrame({
  title,
  accent,
  progress,
  children,
  dark = false,
}: {
  title: string
  accent: string
  progress?: string
  children: ReactNode
  dark?: boolean
}) {
  const leave = () => setState({ minigame: null })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && leave()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <motion.div className="game-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section
        className={`game-card ${dark ? 'game-dark' : ''}`}
        style={{ ['--accent' as string]: accent }}
        initial={{ y: 40, scale: 0.94 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 30, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
        role="dialog"
        aria-label={title}
      >
        <header className="game-head">
          <h2>{title}</h2>
          {progress && <span className="game-progress">{progress}</span>}
        </header>
        {children}
        <button className="game-leave" onClick={leave}>
          Baad mein karenge
        </button>
      </motion.section>
    </motion.div>
  )
}
