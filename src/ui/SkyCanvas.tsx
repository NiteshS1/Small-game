import { useEffect, useRef } from 'react'

type Mode = 'stars' | 'celebrate'

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  rot: number
  vr: number
  life: number
  color: string
  kind: 'heart' | 'petal'
}

const COLORS = ['#f06c9b', '#ffd0e0', '#ffd37a', '#fff4ea', '#c9b6ff']

function drawHeart(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath()
  ctx.moveTo(0, r * 0.35)
  ctx.bezierCurveTo(-r * 1.1, -r * 0.4, -r * 0.5, -r * 1.2, 0, -r * 0.55)
  ctx.bezierCurveTo(r * 0.5, -r * 1.2, r * 1.1, -r * 0.4, 0, r * 0.35)
  ctx.fill()
}

/**
 * Plain HTML canvas layer.
 * - "stars": twinkling stars, drifting petals and the odd shooting star (intro sky)
 * - "celebrate": heart fireworks that keep blooming (after she says yes)
 */
export function SkyCanvas({ mode, reducedMotion }: { mode: Mode; reducedMotion: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let w = 0
    let h = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const stars =
      mode === 'stars'
        ? Array.from({ length: Math.round((w * h) / 5200) }, () => ({
            x: Math.random(),
            y: Math.random() * 0.75,
            r: Math.random() * 1.3 + 0.3,
            p: Math.random() * Math.PI * 2,
            s: 0.6 + Math.random() * 1.8,
          }))
        : []
    const parts: Particle[] = []
    let shooting: { x: number; y: number; vx: number; vy: number; life: number } | null = null
    let lastBurst = 0
    let raf = 0
    let prev = performance.now()

    const burst = (x: number, y: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.3
        const sp = 120 + Math.random() * 220
        parts.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 60,
          r: 5 + Math.random() * 9,
          rot: 0,
          vr: (Math.random() - 0.5) * 3,
          life: 1,
          color: COLORS[i % COLORS.length],
          kind: 'heart',
        })
      }
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now
      ctx.clearRect(0, 0, w, h)
      const t = now / 1000

      if (mode === 'stars') {
        for (const s of stars) {
          const a = reducedMotion ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(t * s.s + s.p))
          ctx.globalAlpha = a
          ctx.fillStyle = '#fff4ea'
          ctx.beginPath()
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2)
          ctx.fill()
        }
        if (!reducedMotion) {
          if (parts.length < 26 && Math.random() < 0.08) {
            parts.push({
              x: Math.random() * w,
              y: -20,
              vx: 15 + Math.random() * 25,
              vy: 25 + Math.random() * 35,
              r: 4 + Math.random() * 4,
              rot: Math.random() * 6,
              vr: (Math.random() - 0.5) * 2,
              life: 1,
              color: Math.random() < 0.7 ? '#ffd0e0' : '#f7a8c4',
              kind: 'petal',
            })
          }
          if (!shooting && Math.random() < 0.004) {
            shooting = { x: Math.random() * w * 0.6, y: Math.random() * h * 0.3, vx: 520, vy: 200, life: 1 }
          }
        }
      } else if (now - lastBurst > (reducedMotion ? 2600 : 900)) {
        lastBurst = now
        burst(w * (0.15 + Math.random() * 0.7), h * (0.15 + Math.random() * 0.45), reducedMotion ? 14 : 26)
      }

      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]
        if (p.kind === 'heart') {
          p.vx *= 1 - dt * 1.4
          p.vy = p.vy * (1 - dt * 1.4) + 110 * dt
          p.life -= dt * 0.45
        } else {
          p.vx += Math.sin(t * 1.5 + p.rot) * 6 * dt
        }
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.rot += p.vr * dt
        if (p.life <= 0 || p.y > h + 30) {
          parts.splice(i, 1)
          continue
        }
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4))
        ctx.fillStyle = p.color
        if (p.kind === 'heart') drawHeart(ctx, p.r)
        else {
          ctx.beginPath()
          ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      if (shooting) {
        const s = shooting
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.life -= dt * 1.1
        const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 0.18, s.y - s.vy * 0.18)
        grad.addColorStop(0, `rgba(255,244,234,${Math.max(0, s.life)})`)
        grad.addColorStop(1, 'rgba(255,244,234,0)')
        ctx.globalAlpha = 1
        ctx.strokeStyle = grad
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x - s.vx * 0.18, s.y - s.vy * 0.18)
        ctx.stroke()
        if (s.life <= 0) shooting = null
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [mode, reducedMotion])

  return <canvas ref={ref} className="sky-canvas" aria-hidden="true" />
}
