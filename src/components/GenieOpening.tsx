'use client'

import { useEffect, useRef, type RefObject } from 'react'

const duration = 1080
const particleCount = 34

type Props = {
  launcherRef: RefObject<HTMLButtonElement | null>
  dialogRef: RefObject<HTMLDivElement | null>
}

export default function GenieOpening({ launcherRef, dialogRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const canvas = canvasRef.current
    const orb = launcherRef.current?.querySelector('.genie-mark')?.getBoundingClientRect()
    // The wrapper stays in place while the inner panel scales and slides.
    const panel = dialogRef.current?.getBoundingClientRect()
    if (motion.matches || !canvas || !orb || !panel) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const root = document.documentElement
    const direction = root.dir === 'rtl' ? -1 : 1
    const from = { x: orb.x + orb.width / 2, y: orb.y + orb.height / 2 }
    const to = { x: direction === 1 ? panel.right - 28 : panel.left + 28, y: panel.bottom - 42 }
    const left = Math.max(0, Math.min(from.x, to.x) - 112)
    const top = Math.max(0, Math.min(from.y, to.y) - 114)
    const width = Math.min(window.innerWidth, Math.max(from.x, to.x) + 112) - left
    const height = Math.min(window.innerHeight, Math.max(from.y, to.y) + 76) - top
    if (width <= 0 || height <= 0) return
    const scale = Math.min(window.devicePixelRatio || 1, 2)
    const theme = getComputedStyle(root)
    const palette = ['--cd-accent', '--cd-accent-h', '--cd-warn'].map((token) => theme.getPropertyValue(token).trim())

    Object.assign(canvas.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    })
    canvas.width = Math.ceil(width * scale)
    canvas.height = Math.ceil(height * scale)
    ctx.scale(scale, scale)
    from.x -= left
    from.y -= top
    to.x -= left
    to.y -= top

    const control = { x: from.x - direction * 92, y: from.y - 20 }
    const point = (t: number) => ({
      x: (1 - t) ** 2 * from.x + 2 * t * (1 - t) * control.x + t ** 2 * to.x,
      y: (1 - t) ** 2 * from.y + 2 * t * (1 - t) * control.y + t ** 2 * to.y,
    })
    const particles = Array.from({ length: particleCount }, (_, index) => ({
      phase: index * 2.399963,
      delay: (index % 9) * 0.024,
      radius: 11 + (index * 17 % 42),
      size: index % 6 === 0 ? 2.1 : 0.75 + (index % 4) * 0.28,
      color: palette[index % palette.length],
    }))

    let frame = 0
    function stop() {
      cancelAnimationFrame(frame)
      ctx?.clearRect(0, 0, width, height)
    }

    const start = performance.now()
    function draw(now: number) {
      if (!ctx) return
      const progress = (now - start) / duration
      if (progress >= 1) {
        stop()
        return
      }

      ctx.clearRect(0, 0, width, height)
      const burst = Math.min(progress * 2.8, 1)
      ctx.globalAlpha = (1 - burst) * 0.52
      ctx.strokeStyle = palette[0]
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(from.x, from.y, 19 + 39 * burst, 0, Math.PI * 2)
      ctx.stroke()

      for (let strand = 0; strand < palette.length; strand++) {
        const head = Math.min(progress * 1.72 - strand * 0.055, 1)
        if (head <= 0) continue
        const tail = Math.max(0, head - 0.46)
        ctx.beginPath()
        for (let step = 0; step <= 16; step++) {
          const t = tail + (head - tail) * step / 16
          const p = point(t)
          const ripple = Math.sin(t * Math.PI) * Math.sin(t * 11 + strand * 1.9)
          const x = p.x + ripple * 7
          const y = p.y + ripple * 13
          if (step === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = palette[strand]
        ctx.globalAlpha = Math.sin(Math.PI * progress) * 0.24
        ctx.lineWidth = 6 - strand
        ctx.stroke()
        ctx.globalAlpha = Math.sin(Math.PI * progress) * 0.8
        ctx.lineWidth = 1.65 - strand * 0.2
        ctx.stroke()
      }

      for (const particle of particles) {
        const t = (progress - particle.delay) * 1.38
        if (t <= 0 || t >= 1) continue
        const p = point(t)
        const radius = Math.sin(Math.PI * t) * particle.radius
        const angle = particle.phase + t * 5
        const x = p.x + Math.cos(angle) * radius
        const y = p.y + Math.sin(angle) * radius * 0.78
        ctx.fillStyle = particle.color
        ctx.globalAlpha = Math.sin(Math.PI * t)
        ctx.beginPath()
        ctx.arc(x, y, particle.size, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.globalAlpha = 1
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    motion.addEventListener('change', stop)
    window.addEventListener('resize', stop)
    return () => {
      stop()
      motion.removeEventListener('change', stop)
      window.removeEventListener('resize', stop)
    }
  }, [launcherRef, dialogRef])

  return <canvas ref={canvasRef} className="genie-opening" aria-hidden="true" />
}
