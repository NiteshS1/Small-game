import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { config, fill } from '../../config'
import { winMinigame } from '../../world/quests'
import { GameFrame } from './GameFrame'

const pick = (arr: readonly string[]) => arr[Math.floor(Math.random() * arr.length)]

export function Quiz() {
  const Q = config.quiz.questions
  const [i, setI] = useState(0)
  const [reply, setReply] = useState<{ text: string; ok: boolean } | null>(null)
  const [wrongPick, setWrongPick] = useState<number | null>(null)
  const q = Q[i]

  const answer = (k: number) => {
    if (reply?.ok) return
    if (k === q.answer) {
      setReply({ text: fill(pick(config.quiz.right)), ok: true })
      setTimeout(() => {
        setReply(null)
        setWrongPick(null)
        if (i + 1 >= Q.length) winMinigame('quiz')
        else setI(i + 1)
      }, 1100)
    } else {
      setWrongPick(k)
      setReply({ text: fill(pick(config.quiz.wrong)), ok: false })
    }
  }

  return (
    <GameFrame title={config.quiz.title} accent={config.characters.mitthu.color} progress={`${i + 1} / ${Q.length}`}>
      <AnimatePresence mode="wait">
        <motion.div
          key={i}
          className="quiz"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.3 }}
        >
          <p className="quiz-q">{fill(q.q)}</p>
          <div className="quiz-options">
            {q.options.map((o, k) => (
              <motion.button
                key={k}
                className={`quiz-opt ${wrongPick === k ? 'quiz-wrong' : ''} ${reply?.ok && k === q.answer ? 'quiz-right' : ''}`}
                onClick={() => answer(k)}
                whileTap={{ scale: 0.96 }}
                animate={wrongPick === k ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
              >
                {fill(o)}
              </motion.button>
            ))}
          </div>
          <p className={`quiz-reply ${reply ? (reply.ok ? 'ok' : 'no') : ''}`} aria-live="polite">
            {reply?.text ?? ' '}
          </p>
        </motion.div>
      </AnimatePresence>
    </GameFrame>
  )
}
