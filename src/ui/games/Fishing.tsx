import { useEffect, useRef, useState } from 'react'
import { config } from '../../config'
import { winMinigame } from '../../world/quests'
import { GameFrame } from './GameFrame'

const NEED = 3
const ZONE = 0.16 // half-width of the catch zone, in track units (0..1)

/** HTML-canvas fishing: tap when the fish swims through the glowing ring. */
export function Fishing() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const fish = useRef({ x: 0.1, v: 0.35, target: 0.8, wiggle: 0 })
  const [caught, setCaught] = useState(0)
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null)
  const flash = useRef(0)
  const caughtRef = useRef(0)

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0
    let h = 0
    const resize = () => {
      w = c.clientWidth
      h = c.clientHeight
      c.width = w * dpr
      c.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)
    const bubbles = Array.from({ length: 18 }, () => ({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 3, v: 0.05 + Math.random() * 0.1 }))
    let raf = 0
    let prev = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now
      const t = now / 1000
      const f = fish.current
      // wander toward a target, pick a new one when close
      const speed = 0.35 + caughtRef.current * 0.18
      const dir = Math.sign(f.target - f.x)
      f.x += dir * speed * dt * (0.6 + Math.abs(Math.sin(t * 2.3)) * 0.8)
      if (Math.abs(f.target - f.x) < 0.02) f.target = 0.06 + Math.random() * 0.88
      f.v = dir
      f.wiggle += dt * 14

      // water
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#73c7e6')
      g.addColorStop(1, '#28386f')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      // light rays
      ctx.globalAlpha = 0.08
      ctx.fillStyle = '#fff'
      for (let i = 0; i < 5; i++) {
        const x = ((i / 5 + t * 0.02) % 1) * w
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x + 40, 0)
        ctx.lineTo(x - 30, h)
        ctx.lineTo(x - 70, h)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      // bubbles
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'
      bubbles.forEach((b) => {
        b.y -= b.v * dt
        if (b.y < 0) b.y = 1
        ctx.beginPath()
        ctx.arc(b.x * w + Math.sin(t + b.x * 10) * 4, b.y * h, b.s, 0, Math.PI * 2)
        ctx.stroke()
      })
      // seaweed
      ctx.strokeStyle = '#3f8f6a'
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
      ;[0.08, 0.2, 0.86, 0.94].forEach((sx, i) => {
        ctx.beginPath()
        ctx.moveTo(sx * w, h)
        for (let k = 1; k <= 5; k++) ctx.lineTo(sx * w + Math.sin(t * 1.5 + k + i) * 6, h - k * (h / 9))
        ctx.stroke()
      })
      // catch ring (bobber line from top)
      const cx = w / 2
      const cy = h * 0.55
      const inZone = Math.abs(f.x - 0.5) < ZONE
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(cx, 0)
      ctx.lineTo(cx, cy - h * 0.18)
      ctx.stroke()
      ctx.fillStyle = inZone ? 'rgba(139,224,139,0.35)' : 'rgba(255,244,234,0.15)'
      ctx.strokeStyle = inZone ? '#8be08b' : 'rgba(255,244,234,0.8)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.ellipse(cx, cy, ZONE * w, h * 0.18, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      // fish
      const fx = f.x * w
      const fy = cy + Math.sin(t * 2) * h * 0.06
      ctx.save()
      ctx.translate(fx, fy)
      ctx.scale(f.v < 0 ? -1 : 1, 1)
      ctx.fillStyle = '#ff9a5c'
      ctx.beginPath()
      ctx.ellipse(0, 0, 26, 14, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      const tw = Math.sin(f.wiggle) * 5
      ctx.moveTo(-20, 0)
      ctx.lineTo(-40, -12 + tw)
      ctx.lineTo(-40, 12 + tw)
      ctx.fill()
      ctx.fillStyle = '#fff4ea'
      ctx.beginPath()
      ctx.ellipse(4, 3, 12, 6, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#2a1f4a'
      ctx.beginPath()
      ctx.arc(14, -4, 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      // catch flash
      if (flash.current > 0) {
        flash.current -= dt
        ctx.fillStyle = `rgba(255,244,234,${flash.current})`
        ctx.fillRect(0, 0, w, h)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  const cast = () => {
    if (caughtRef.current >= NEED) return
    if (Math.abs(fish.current.x - 0.5) < ZONE) {
      caughtRef.current += 1
      setCaught(caughtRef.current)
      flash.current = 0.6
      fish.current.x = Math.random() < 0.5 ? 0.04 : 0.96
      fish.current.target = 0.5
      setMsg({ t: config.fishing.caught, ok: true })
      if (caughtRef.current >= NEED) setTimeout(() => winMinigame('fishing'), 900)
    } else {
      setMsg({ t: config.fishing.missed, ok: false })
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key.toLowerCase() === 'e') {
        e.preventDefault()
        cast()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <GameFrame title={config.fishing.title} accent={config.characters.quack.color} progress={`🐟 ${caught} / ${NEED}`}>
      <canvas ref={canvas} className="fish-canvas" onPointerDown={cast} aria-label="Fishing pond" />
      <p className={`game-msg ${msg ? (msg.ok ? 'ok' : 'no') : ''}`} aria-live="polite">
        {msg?.t ?? ' '}
      </p>
      <button className="btn btn-primary" onClick={cast}>
        {config.fishing.button}
      </button>
    </GameFrame>
  )
}
