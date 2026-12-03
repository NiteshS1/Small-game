import { config, fill, type NpcId } from '../config'
import {
  allCollected,
  collectLetter,
  getState,
  LETTER_COUNT,
  setQuest,
  setState,
  showToast,
  startDialogue,
  type GameState,
  type Line,
  type MiniGame,
} from '../store'
import { LANTERN_SLOTS, SPOTS } from './layout'

type Raw = string | { you: string }

/** Which letter each friend is keeping safe. */
export const LETTER_OF: Record<Exclude<NpcId, 'pip'>, number> = {
  mitthu: 0,
  mochi: 1,
  quack: 2,
  biscuit: 3,
  hoot: 4,
  nova: 5,
  bao: 6,
  waddles: 7,
}

const GAME_OWNER: Record<MiniGame, NpcId> = {
  quiz: 'mitthu',
  fishing: 'quack',
  stars: 'nova',
  melody: 'bao',
  memory: 'waddles',
}

function lines(who: NpcId, raw: readonly Raw[], vars: Record<string, string | number> = {}): Line[] {
  return raw.map((r) => (typeof r === 'string' ? { who, text: fill(r, vars) } : { who: 'you', text: fill(r.you, vars) }))
}

const D = config.dialogue

/** Give her the friend's letter after their thank-you lines. */
function reward(id: Exclude<NpcId, 'pip'>, extra?: () => void) {
  setQuest(id, 2)
  startDialogue(lines(id, D[id].reward as readonly Raw[]), () => {
    setQuest(id, 3)
    extra?.()
    collectLetter(LETTER_OF[id])
  })
}

const play = (game: MiniGame) => () => setState({ minigame: game })

export function talkTo(id: NpcId) {
  const s = getState()
  const stage = s.quests[id]

  switch (id) {
    case 'pip': {
      if (stage === 0) return startDialogue(lines('pip', D.pip.first), () => setQuest('pip', 1))
      if (allCollected(s)) return startDialogue(lines('pip', D.pip.done))
      return startDialogue(lines('pip', D.pip.progress, { left: LETTER_COUNT - s.collected.length }))
    }
    case 'mitthu':
    case 'quack':
    case 'bao':
    case 'waddles': {
      const game = ({ mitthu: 'quiz', quack: 'fishing', bao: 'melody', waddles: 'memory' } as const)[id]
      if (stage === 0) return startDialogue(lines(id, D[id].first as readonly Raw[]), () => (setQuest(id, 1), play(game)()))
      if (stage === 1) return startDialogue(lines(id, D[id].retry as readonly Raw[]), play(game))
      if (stage === 2) return reward(id, id === 'quack' ? () => setState({ hasFish: true }) : undefined)
      return startDialogue(lines(id, D[id].after as readonly Raw[]))
    }
    case 'mochi': {
      const found = s.bunniesFound.length
      if (stage === 0) {
        return startDialogue(lines('mochi', D.mochi.first), () => {
          setQuest('mochi', 1)
          if (getState().bunniesFound.length >= 3) reward('mochi')
        })
      }
      if (stage < 3 && found >= 3) return reward('mochi')
      if (stage < 3) return startDialogue(lines('mochi', D.mochi.waiting, { found }))
      return startDialogue(lines('mochi', D.mochi.after))
    }
    case 'biscuit': {
      if (stage === 3) return startDialogue(lines('biscuit', D.biscuit.after))
      if (s.hasFish) return reward('biscuit', () => setState({ hasFish: false }))
      return startDialogue(lines('biscuit', D.biscuit.sleeping), () => setQuest('biscuit', 1))
    }
    case 'hoot': {
      if (stage === 0) {
        return startDialogue([...lines('hoot', D.hoot.first), ...lines('hoot', D.hoot.riddle)], () => setQuest('hoot', 1))
      }
      if (stage === 1) return startDialogue(lines('hoot', D.hoot.riddle))
      if (stage === 2) return reward('hoot')
      return startDialogue(lines('hoot', D.hoot.after))
    }
    case 'nova': {
      if (stage === 0) return startDialogue(lines('nova', D.nova.first), () => setQuest('nova', 1))
      if (stage === 1) return startDialogue(lines('nova', D.nova.retry), play('stars'))
      if (stage === 2) return reward('nova')
      return startDialogue(lines('nova', D.nova.after))
    }
  }
}

/** A mini-game was won: the owner thanks her and hands over the letter. */
export function winMinigame(game: MiniGame) {
  const id = GAME_OWNER[game] as Exclude<NpcId, 'pip'>
  setState({ minigame: null })
  setTimeout(() => reward(id, id === 'quack' ? () => setState({ hasFish: true }) : undefined), 300)
}

// ------------------------------------------------------------ puzzle actions

export function rustleBush(i: number) {
  const s = getState()
  if (!SPOTS.bunnyBushes.includes(i) || s.bunniesFound.includes(i)) return showToast(config.decoys.bush)
  const found = [...s.bunniesFound, i]
  setState({ bunniesFound: found })
  if (found.length >= 3) {
    if (s.quests.mochi >= 1) setQuest('mochi', 2)
    showToast('Teeno bunnies mil gaye! Mochi ke paas wapas jao. 🐰')
  } else showToast(`Ek baby bunny mil gaya! (${found.length} of 3)`)
}

export function lightLantern(slot: number) {
  const s = getState()
  if (s.chestOpen || s.lanternsLit.includes(slot)) return
  const order = config.lanternOrder
  const color = LANTERN_SLOTS[slot]
  const n = s.lanternsLit.length
  if (color === order[n]) {
    const lit = [...s.lanternsLit, slot]
    setState({ lanternsLit: lit })
    if (lit.length === order.length) {
      setState({ chestOpen: true })
      setQuest('hoot', 2)
      showToast('Click! Chest khul gaya. Professor Hoot se baat karo. 🦉')
    }
  } else {
    setState({ lanternsLit: [] })
    setTimeout(() => {
      if (getState().quests.hoot >= 1) startDialogue(lines('hoot', D.hoot.wrong))
      else showToast('Lanterns phir se bujh gaye. Shayad koi order hai? Owl se poochho.')
    }, 350)
  }
}

export function lookThroughTelescope() {
  const s = getState()
  if (s.quests.nova === 0) return talkTo('nova')
  if (s.quests.nova >= 2) return showToast(config.starGame.done)
  setState({ minigame: 'stars' })
}

export function openGift() {
  if (allCollected()) setState({ phase: 'opening', nearby: null })
  else showToast(`${config.hud.lockedGift} (${LETTER_COUNT - getState().collected.length} baaki)`)
}

// ------------------------------------------------------------ guidance

/** Should this friend show a floating heart? */
export function needsYou(id: NpcId, s: GameState) {
  const q = s.quests[id]
  if (id === 'pip') return q === 0 || allCollected(s)
  if (id === 'biscuit') return q < 3 && s.hasFish
  if (id === 'mochi') return q === 0 || (q < 3 && s.bunniesFound.length >= 3)
  return q === 0 || q === 2
}

/** Points the heart compass is drawn toward. */
export function objectives(s: GameState): { x: number; z: number }[] {
  if (allCollected(s)) return [SPOTS.gift]
  const out: { x: number; z: number }[] = []
  if (s.quests.pip === 0) return [SPOTS.pip]
  const ids = Object.keys(LETTER_OF) as Exclude<NpcId, 'pip'>[]
  for (const id of ids) {
    if (s.quests[id] >= 3) continue
    if (id === 'mochi' && s.quests.mochi >= 1 && s.bunniesFound.length < 3) {
      SPOTS.bunnyBushes.filter((b) => !s.bunniesFound.includes(b)).forEach((b) => out.push(SPOTS.bushes[b]))
      continue
    }
    if (id === 'hoot' && s.quests.hoot === 1) {
      out.push(SPOTS.chest)
      continue
    }
    if (id === 'nova' && s.quests.nova === 1) {
      out.push(SPOTS.telescope)
      continue
    }
    out.push(SPOTS[id])
  }
  return out
}

if (import.meta.env.DEV) {
  Object.assign((window as unknown as { __game: object }).__game ?? {}, { talkTo, winMinigame, rustleBush, lightLantern, openGift })
}
