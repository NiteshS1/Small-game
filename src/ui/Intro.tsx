import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'motion/react'
import { config } from '../config'
import { SkyCanvas } from './SkyCanvas'

function useLayer(mx: MotionValue<number>, my: MotionValue<number>, depth: number) {
  const x = useTransform(mx, (v) => v * depth)
  const y = useTransform(my, (v) => v * depth * 0.6)
  return { x, y }
}

export function Intro({ onStart, reducedMotion }: { onStart: () => void; reducedMotion: boolean }) {
  const [page, setPage] = useState(0)
  const pages = config.intro.pages
  const last = page >= pages.length - 1
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const mx = useSpring(rawX, { stiffness: 60, damping: 18 })
  const my = useSpring(rawY, { stiffness: 60, damping: 18 })

  useEffect(() => {
    if (reducedMotion) return
    const move = (e: PointerEvent) => {
      rawX.set((e.clientX / window.innerWidth - 0.5) * 2)
      rawY.set((e.clientY / window.innerHeight - 0.5) * 2)
    }
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return
      rawX.set(Math.max(-1, Math.min(1, e.gamma / 30)))
      rawY.set(Math.max(-1, Math.min(1, (e.beta - 45) / 30)))
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('deviceorientation', tilt)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('deviceorientation', tilt)
    }
  }, [rawX, rawY, reducedMotion])

  const far = useLayer(mx, my, -10)
  const mid = useLayer(mx, my, -26)
  const isle = useLayer(mx, my, -44)
  const near = useLayer(mx, my, -80)
  const text = useLayer(mx, my, 8)

  return (
    <motion.section
      className="intro"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.08, filter: 'blur(6px)' }}
      transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }}
    >
      <SkyCanvas mode="stars" reducedMotion={reducedMotion} />

      <motion.svg className="layer layer-far" style={far} viewBox="0 0 1440 400" preserveAspectRatio="none" aria-hidden>
        <path
          d="M0 260 C 160 180 260 230 380 190 S 620 120 760 200 S 1040 140 1180 210 S 1380 170 1440 200 V400 H0Z"
          fill="#4b3a7a"
        />
      </motion.svg>
      <motion.svg className="layer layer-mid" style={mid} viewBox="0 0 1440 400" preserveAspectRatio="none" aria-hidden>
        <path
          d="M0 300 C 200 250 330 300 520 260 S 860 230 1000 290 S 1300 240 1440 270 V400 H0Z"
          fill="#6a4f8f"
        />
      </motion.svg>

      <motion.div className="layer layer-isle" style={isle} aria-hidden>
        <svg viewBox="0 0 420 340" className="isle-svg">
          <defs>
            <radialGradient id="glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffd37a" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#ffd37a" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* rock */}
          <path d="M40 150 Q 210 175 380 150 L 300 230 L 250 320 L 210 280 L 160 300 L 120 220 Z" fill="#6b4f63" />
          <path d="M40 150 Q 210 175 380 150 L 360 178 Q 210 200 60 178 Z" fill="#b98463" />
          {/* grass */}
          <ellipse cx="210" cy="148" rx="172" ry="26" fill="#8cc084" />
          {/* cherry tree */}
          <rect x="112" y="78" width="12" height="70" rx="5" fill="#7a5243" />
          <circle cx="118" cy="70" r="36" fill="#f7a8c4" />
          <circle cx="92" cy="86" r="24" fill="#ffd0e0" />
          <circle cx="146" cy="84" r="26" fill="#ffd0e0" />
          <circle cx="122" cy="44" r="22" fill="#ffd0e0" />
          {/* gift */}
          <rect x="230" y="112" width="40" height="34" rx="3" fill="#f06c9b" />
          <rect x="226" y="104" width="48" height="12" rx="3" fill="#f06c9b" />
          <rect x="246" y="104" width="8" height="42" fill="#ffd37a" />
          <path d="M250 104 q -16 -16 -18 -2 q 4 6 18 2 q 14 4 18 -2 q -2 -14 -18 2" fill="#ffd37a" />
          {/* envelope glow */}
          <circle cx="320" cy="98" r="30" fill="url(#glow)" />
          <rect x="306" y="88" width="28" height="19" rx="2" fill="#fff4ea" />
          <path d="M306 88 L320 99 L334 88" stroke="#f7a8c4" strokeWidth="2" fill="none" />
          {/* tiny lamp */}
          <rect x="182" y="96" width="3" height="50" fill="#3d2f4f" />
          <circle cx="183.5" cy="94" r="6" fill="#fff1c4" />
          <circle cx="183.5" cy="94" r="16" fill="url(#glow)" />
        </svg>
      </motion.div>

      <motion.svg className="layer layer-near" style={near} viewBox="0 0 1440 260" preserveAspectRatio="none" aria-hidden>
        <g fill="#ffe3ec" opacity="0.95">
          <ellipse cx="120" cy="210" rx="190" ry="70" />
          <ellipse cx="300" cy="235" rx="170" ry="55" />
          <ellipse cx="1180" cy="220" rx="220" ry="70" />
          <ellipse cx="1380" cy="200" rx="140" ry="60" />
          <ellipse cx="720" cy="270" rx="420" ry="60" />
        </g>
      </motion.svg>

      <motion.div className="intro-copy" style={text}>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {config.intro.greeting} {config.herName}
        </motion.h1>
        <div className="story">
          <AnimatePresence mode="wait">
            <motion.p
              key={page}
              initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
              transition={{ duration: 0.6, delay: page === 0 ? 1.0 : 0 }}
            >
              {pages[page]}
            </motion.p>
          </AnimatePresence>
          <div className="story-dots" aria-hidden>
            {pages.map((_, i) => (
              <span key={i} data-on={i === page} />
            ))}
          </div>
        </div>
        <motion.button
          className="btn btn-primary"
          onClick={() => (last ? onStart() : setPage(page + 1))}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 1.6 }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
        >
          {last ? config.intro.button : config.intro.next}
        </motion.button>
      </motion.div>
    </motion.section>
  )
}
