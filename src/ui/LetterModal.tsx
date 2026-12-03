import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { config } from '../config'
import { LETTER_COUNT, setState, useGame } from '../store'

export function LetterModal({ index }: { index: number }) {
  const letter = config.letters[index]
  const found = useGame((s) => s.collected.length)
  const closeRef = useRef<HTMLButtonElement>(null)
  const close = () => setState({ openLetter: null })

  useEffect(() => {
    const t = setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 900)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const isLast = found >= LETTER_COUNT

  return (
    <motion.div
      className="letter-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={close}
    >
      <div className="letter-stage" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="letter-title">
        {/* envelope back */}
        <motion.div
          className="envelope"
          initial={{ y: 80, opacity: 0, rotate: -4 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 140, damping: 18 }}
        >
          <motion.div
            className="envelope-flap"
            initial={{ rotateX: 0 }}
            animate={{ rotateX: 180 }}
            transition={{ delay: 0.35, duration: 0.5, ease: 'easeInOut' }}
          />
        </motion.div>

        {/* the letter slides out */}
        <motion.article
          className="paper"
          initial={{ y: 140, opacity: 0, scale: 0.9 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 60, opacity: 0, scale: 0.95 }}
          transition={{ delay: 0.7, type: 'spring', stiffness: 110, damping: 16 }}
        >
          <p className="paper-count">
            Letter {index + 1} of {LETTER_COUNT}
          </p>
          <h2 id="letter-title">{letter.title}</h2>
          {letter.photo ? (
            <figure className="polaroid">
              <img src={letter.photo} alt={letter.caption || ''} />
              {letter.caption && <figcaption>{letter.caption}</figcaption>}
            </figure>
          ) : null}
          {letter.body.split(/\n\n+/).map((para, i) => (
            <p key={i} className="paper-body">
              {para.split('\n').map((line, j, arr) => (
                <span key={j}>
                  {line}
                  {j < arr.length - 1 && <br />}
                </span>
              ))}
            </p>
          ))}
          <p className="paper-sign">— {config.yourName}</p>
          <button ref={closeRef} className="btn btn-primary paper-btn" onClick={close}>
            {isLast ? 'Gift kholne chalo' : 'Aage dhoondhte hain'}
          </button>
        </motion.article>
      </div>
    </motion.div>
  )
}
