import { useEffect } from 'react'
import { motion } from 'motion/react'
import { config, type NpcId } from '../config'
import { LETTER_COUNT, setState, useGame } from '../store'

const ORDER: Exclude<NpcId, 'pip'>[] = ['mitthu', 'mochi', 'quack', 'biscuit', 'hoot', 'nova', 'bao', 'waddles']

export function Journal() {
  const quests = useGame((s) => s.quests)
  const collected = useGame((s) => s.collected.length)
  const hasFish = useGame((s) => s.hasFish)
  const bunnies = useGame((s) => s.bunniesFound.length)
  const close = () => setState({ journalOpen: false })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => (e.key === 'Escape' || e.key.toLowerCase() === 'j') && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const status = (id: Exclude<NpcId, 'pip'>) => {
    const q = quests[id]
    if (q >= 3) return 'done'
    if (q === 2 || (id === 'biscuit' && hasFish) || (id === 'mochi' && bunnies >= 3)) return 'ready'
    if (q >= 1) return 'started'
    return 'new'
  }

  return (
    <motion.div className="journal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
      <motion.section
        className="journal"
        initial={{ rotate: -3, y: 40, scale: 0.95 }}
        animate={{ rotate: -1, y: 0, scale: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="journal-title"
      >
        <h2 id="journal-title">{config.journal.title}</h2>
        <p className="journal-count">
          {collected} of {LETTER_COUNT} letters found
        </p>
        <ol className="journal-list">
          {ORDER.map((id) => {
            const st = status(id)
            return (
              <li key={id} className={`journal-item journal-${st}`}>
                <span className="journal-dot" style={{ background: config.characters[id].color }} aria-hidden />
                <span className="journal-task">{config.journal.tasks[id]}</span>
                <span className="journal-state">
                  {st === 'done' ? 'Letter mil gaya' : st === 'ready' ? 'Ready! Baat karo' : st === 'started' ? 'In progress' : 'Not met yet'}
                </span>
              </li>
            )
          })}
        </ol>
        {hasFish && <p className="journal-bag">In your bag: one very fresh fish 🐟</p>}
        <button className="btn btn-primary" onClick={close}>
          Close notebook
        </button>
      </motion.section>
    </motion.div>
  )
}
