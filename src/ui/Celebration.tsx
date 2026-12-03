import { motion } from 'motion/react'
import { config } from '../config'
import { SkyCanvas } from './SkyCanvas'

export function Celebration({ onReplay, reducedMotion }: { onReplay: () => void; reducedMotion: boolean }) {
  const today = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <motion.div className="yes-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <SkyCanvas mode="celebrate" reducedMotion={reducedMotion} />
      <motion.div
        className="yes-card"
        initial={{ scale: 0.6, rotate: -6, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 110, damping: 12, delay: 0.15 }}
      >
        <motion.svg
          viewBox="0 0 32 32"
          className="yes-heart"
          aria-hidden
          animate={reducedMotion ? undefined : { scale: [1, 1.14, 1, 1.08, 1] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            fill="#f06c9b"
            d="M16 28s-11-6.6-11-14.2C5 9.4 8.2 6.5 11.6 6.5c2 0 3.6 1 4.4 2.6.8-1.6 2.4-2.6 4.4-2.6 3.4 0 6.6 2.9 6.6 7.3C27 21.4 16 28 16 28z"
          />
        </motion.svg>
        <h2>{config.yes.title}</h2>
        {config.yes.photo && (
          <figure className="polaroid polaroid-yes">
            <img src={config.yes.photo} alt="" />
          </figure>
        )}
        <p className="yes-message">{config.yes.message}</p>
        <p className="yes-date">
          {config.herName} &amp; {config.yourName}
          <br />
          since {today}
        </p>
        <button className="btn btn-ghost-dark" onClick={onReplay}>
          {config.yes.replay}
        </button>
      </motion.div>
    </motion.div>
  )
}
