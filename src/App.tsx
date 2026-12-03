import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react'
import { config } from './config'
import { resetGame, setState, useGame } from './store'
import { Intro } from './ui/Intro'
import { Hud } from './ui/Hud'
import { LetterModal } from './ui/LetterModal'
import { Question } from './ui/Question'
import { Celebration } from './ui/Celebration'
import { StarGame } from './ui/StarGame'
import { DialogueBox } from './ui/Dialogue'
import { Journal } from './ui/Journal'
import { Quiz } from './ui/games/Quiz'
import { Fishing } from './ui/games/Fishing'
import { Melody } from './ui/games/Melody'
import { Memory } from './ui/games/Memory'

const loadScene = () => import('./world/Scene')
const Scene = lazy(loadScene)

export default function App() {
  const phase = useGame((s) => s.phase)
  const openLetter = useGame((s) => s.openLetter)
  const minigame = useGame((s) => s.minigame)
  const dialogue = useGame((s) => s.dialogue !== null)
  const journal = useGame((s) => s.journalOpen)
  const reducedMotion = useReducedMotion() ?? false
  const [sceneKey, setSceneKey] = useState(0)
  const [ready, setReady] = useState(false)
  const [musicOn, setMusicOn] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)

  // start downloading the 3D world while she reads the intro
  useEffect(() => {
    void loadScene()
  }, [])

  useEffect(() => {
    if (!config.music) return
    const a = new Audio(config.music)
    a.loop = true
    a.volume = 0.45
    audio.current = a
    return () => a.pause()
  }, [])

  const toggleMusic = () => {
    const a = audio.current
    if (!a) return
    if (a.paused) a.play().then(() => setMusicOn(true)).catch(() => setMusicOn(false))
    else {
      a.pause()
      setMusicOn(false)
    }
  }

  const start = () => {
    setState({ phase: 'world' })
    audio.current
      ?.play()
      .then(() => setMusicOn(true))
      .catch(() => setMusicOn(false))
  }

  const replay = () => {
    setReady(false)
    setSceneKey((k) => k + 1)
    resetGame()
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="app">
        {phase !== 'intro' && (
          <Suspense fallback={null}>
            <Scene key={sceneKey} reducedMotion={reducedMotion} onReady={() => setReady(true)} />
          </Suspense>
        )}
        <AnimatePresence>
          {phase !== 'intro' && !ready && (
            <motion.div key="loading" className="loading" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9 }}>
              <svg viewBox="0 0 32 32" className="loading-heart" aria-hidden>
                <path d="M16 28s-11-6.6-11-14.2C5 9.4 8.2 6.5 11.6 6.5c2 0 3.6 1 4.4 2.6.8-1.6 2.4-2.6 4.4-2.6 3.4 0 6.6 2.9 6.6 7.3C27 21.4 16 28 16 28z" />
              </svg>
              <p>Islands ban rahe hain…</p>
            </motion.div>
          )}
        </AnimatePresence>

        {phase === 'world' && ready && (
          <Hud musicOn={musicOn} onToggleMusic={config.music ? toggleMusic : undefined} />
        )}

        <AnimatePresence>
          {phase === 'intro' && <Intro key="intro" onStart={start} reducedMotion={reducedMotion} />}
        </AnimatePresence>
        <AnimatePresence>
          {openLetter !== null && phase === 'world' && <LetterModal key={`letter-${openLetter}`} index={openLetter} />}
        </AnimatePresence>
        <AnimatePresence>{dialogue && phase === 'world' && <DialogueBox key="dlg" />}</AnimatePresence>
        <AnimatePresence>{journal && phase === 'world' && <Journal key="journal" />}</AnimatePresence>
        <AnimatePresence>
          {phase === 'world' && minigame === 'stars' && <StarGame key="stars" />}
          {phase === 'world' && minigame === 'quiz' && <Quiz key="quiz" />}
          {phase === 'world' && minigame === 'fishing' && <Fishing key="fishing" />}
          {phase === 'world' && minigame === 'melody' && <Melody key="melody" />}
          {phase === 'world' && minigame === 'memory' && <Memory key="memory" />}
        </AnimatePresence>
        <AnimatePresence>{phase === 'question' && <Question key="q" />}</AnimatePresence>
        <AnimatePresence>
          {phase === 'yes' && <Celebration key="yes" onReplay={replay} reducedMotion={reducedMotion} />}
        </AnimatePresence>
      </main>
    </MotionConfig>
  )
}
