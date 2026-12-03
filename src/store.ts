import { useSyncExternalStore } from 'react'
import { config, type NpcId } from './config'

export type Phase = 'intro' | 'world' | 'opening' | 'question' | 'yes'
export type MiniGame = 'quiz' | 'fishing' | 'stars' | 'melody' | 'memory'

/** Dialogue line: NPC speech, or her reply. */
export type Line = { who: NpcId | 'you'; text: string }

export type Dialogue = {
  lines: Line[]
  index: number
  /** Runs when the last line is dismissed */
  then?: () => void
}

/**
 * Quest stage per friend:
 * 0 = not met · 1 = task given · 2 = task done, reward pending · 3 = letter given
 */
export type Quests = Record<NpcId, number>

export type GameState = {
  phase: Phase
  collected: number[]
  openLetter: number | null
  toast: string | null
  nearby: { id: string; label: string } | null
  zone: string | null
  minigame: MiniGame | null
  dialogue: Dialogue | null
  journalOpen: boolean
  quests: Quests
  hasFish: boolean
  bunniesFound: number[]
  /** Lantern colours lit so far, in order */
  lanternsLit: number[]
  chestOpen: boolean
}

const freshQuests = (): Quests => ({
  pip: 0,
  mitthu: 0,
  mochi: 0,
  quack: 0,
  biscuit: 0,
  hoot: 0,
  nova: 0,
  bao: 0,
  waddles: 0,
})

const fresh = (): Omit<GameState, 'phase'> => ({
  collected: [],
  openLetter: null,
  toast: null,
  nearby: null,
  zone: null,
  minigame: null,
  dialogue: null,
  journalOpen: false,
  quests: freshQuests(),
  hasFish: false,
  bunniesFound: [],
  lanternsLit: [],
  chestOpen: false,
})

let state: GameState = { phase: 'intro', ...fresh() }

const listeners = new Set<() => void>()

export const getState = () => state

export function setState(patch: Partial<GameState>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

export function setQuest(id: NpcId, stage: number) {
  setState({ quests: { ...state.quests, [id]: stage } })
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Select a primitive or stable reference from the store. */
export function useGame<T>(selector: (s: GameState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state))
}

export const LETTER_COUNT = config.letters.length

export const allCollected = (s: GameState = state) => s.collected.length >= LETTER_COUNT

export function collectLetter(i: number) {
  if (state.collected.includes(i)) return
  setState({ collected: [...state.collected, i], openLetter: i, nearby: null })
}

let toastTimer: ReturnType<typeof setTimeout> | undefined
export function showToast(msg: string, ms = 2800) {
  setState({ toast: msg })
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => setState({ toast: null }), ms)
}

export function startDialogue(lines: Line[], then?: () => void) {
  if (!lines.length) {
    then?.()
    return
  }
  setState({ dialogue: { lines, index: 0, then }, nearby: null })
}

export function advanceDialogue() {
  const d = state.dialogue
  if (!d) return
  if (d.index < d.lines.length - 1) {
    setState({ dialogue: { ...d, index: d.index + 1 } })
  } else {
    setState({ dialogue: null })
    d.then?.()
  }
}

export function resetGame() {
  setState({ phase: 'world', ...fresh() })
}

/** True while an overlay should freeze the player. */
export const isBusy = (s: GameState = state) =>
  s.phase !== 'world' || s.openLetter !== null || s.minigame !== null || s.dialogue !== null || s.journalOpen

/** Player position shared between the 3D world and the DOM (no re-renders). */
export const playerPos = { x: 0, z: 5 }

/** Tap-to-move target set by clicking the ground. */
export const moveTarget = { active: false, x: 0, z: 0, setAt: 0 }

/** Dev helper: jump the player somewhere (applied on the next frame). */
export const teleport: { to: { x: number; z: number } | null } = { to: null }

/** Set by the world each frame: 0 = far from the nearest goal, 1 = right on top of it. */
export const warmth = { value: 0 }

if (import.meta.env.DEV) {
  ;(window as unknown as { __game: unknown }).__game = { getState, setState, playerPos, teleport, advanceDialogue }
}
