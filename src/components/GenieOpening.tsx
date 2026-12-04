import { useLayoutEffect, useRef, type RefObject } from 'react'

const glintDuration = 150
const flightDuration = 650
const finalApproach = 0.2
const orbitSpeed = 1 / (1 - finalApproach / 2)

type Props = {
  launcherRef: RefObject<HTMLButtonElement | null>
  dialogRef: RefObject<HTMLDivElement | null>
}

type Point = { x: number; y: number }

function center(rect: DOMRect) {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

function distance(a: Point, b: Point) {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

function interpolate(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

function roundedRoute(waypoints: Point[]) {
  const samples = [{ point: waypoints[0], length: 0 }]
  let length = 0

  function add(point: Point) {
    length += distance(samples[samples.length - 1].point, point)
    samples.push({ point, length })
  }

  // Sample the rounded corners, so progress follows distance even on long edges.
  for (let i = 1; i < waypoints.length - 1; i++) {
    const corner = waypoints[i]
    const incoming = distance(corner, waypoints[i - 1])
    const outgoing = distance(corner, waypoints[i + 1])
    const radius = Math.min(52, incoming / 2, outgoing / 2)
    if (radius === 0) continue

    const entry = interpolate(corner, waypoints[i - 1], radius / incoming)
    const exit = interpolate(corner, waypoints[i + 1], radius / outgoing)
    add(entry)
    for (let step = 1; step <= 8; step++) {
      const t = step / 8
      add(interpolate(interpolate(entry, corner, t), interpolate(corner, exit, t), t))
    }
  }
  const end = waypoints[waypoints.length - 1]
  add(end)

  return (progress: number) => {
    const target = progress * length
    const index = samples.findIndex((sample, i) => i > 0 && sample.length > target)
    if (index < 0) return end

    const from = samples[index - 1]
    const to = samples[index]
    return interpolate(from.point, to.point, (target - from.length) / (to.length - from.length))
  }
}

export default function GenieOpening({ launcherRef, dialogRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const canvas = canvasRef.current
    const dialog = dialogRef.current
    const lamp = launcherRef.current?.querySelector('.genie-mark')
    if (motion.matches || !canvas || !dialog || !lamp) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const sprite = new window.Image()
    sprite.src = '/genie-flight.webp'
    const root = document.documentElement
    const direction = root.dir === 'rtl' ? 1 : -1
    const light = root.dataset.theme === 'light'
    const smoke = light ? '#007c96' : '#00d4ff'
    const spark = light ? '#ad680e' : '#ffd28a'

    let frame = 0
    let delay = 0
    function stop() {
      window.clearTimeout(delay)
      cancelAnimationFrame(frame)
      dialog?.removeAttribute('data-genie-flight')
      if (canvas) {
        canvas.width = 0
        canvas.height = 0
        canvas.removeAttribute('style')
      }
    }

    dialog.setAttribute('data-genie-flight', '')
    delay = window.setTimeout(launch, glintDuration)
    motion.addEventListener('change', stop)
    window.addEventListener('resize', stop)
    window.visualViewport?.addEventListener('resize', stop)

    function launch() {
      // The skeleton and loaded header position the same portrait in the fixed dialog.
      const portrait = dialog?.querySelector('.genie-portrait')
      if (!portrait || !dialog || !sprite.complete || !sprite.naturalWidth || !canvas || !ctx || !lamp) {
        stop()
        return
      }

      const from = center(lamp.getBoundingClientRect())
      const to = center(portrait.getBoundingClientRect())
      const bounds = dialog.getBoundingClientRect()
      const inset = Math.min(30, bounds.width / 4, bounds.height / 4)
      const innerTop = bounds.top + inset
      const innerBottom = bounds.bottom - inset
      const near = direction === -1 ? bounds.right - inset : bounds.left + inset
      const far = direction === -1 ? bounds.left + inset : bounds.right - inset
      const orbit = roundedRoute([
        from,
        { x: near, y: innerBottom },
        { x: far, y: innerBottom },
        { x: far, y: innerTop },
        { x: near, y: innerTop },
        { x: near, y: innerBottom },
        { x: near + (far - near) * 0.3, y: innerBottom },
        { x: to.x - direction * 38, y: to.y + Math.min(110, bounds.height / 4) },
        to,
      ])
      const padding = 52
      const left = Math.max(0, Math.min(from.x, bounds.left) - padding)
      const top = Math.max(0, Math.min(from.y, bounds.top) - padding)
      const width = Math.min(window.innerWidth, Math.max(from.x, bounds.right) + padding) - left
      const height = Math.min(window.innerHeight, Math.max(from.y, bounds.bottom) + padding) - top
      if (width <= 0 || height <= 0) {
        stop()
        return
      }

      const scale = Math.min(window.devicePixelRatio || 1, 1.5)
      Object.assign(canvas.style, {
        left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`,
      })
      canvas.width = Math.ceil(width * scale)
      canvas.height = Math.ceil(height * scale)
      ctx.scale(scale, scale)

      function point(t: number) {
        const position = orbit(t)
        return { x: position.x - left, y: position.y - top }
      }

      const start = performance.now()
      function draw(now: number) {
        if (!ctx) return
        const progress = Math.max(0, (now - start) / flightDuration)
        if (progress >= 1) {
          stop()
          return
        }

        const head = progress < 1 - finalApproach
          ? progress * orbitSpeed
          : 1 - orbitSpeed * (1 - progress) ** 2 / (2 * finalApproach)
        const trail = Math.max(0, head - 0.21)
        const fade = Math.sin(Math.PI * progress)
        ctx.clearRect(0, 0, width, height)
        ctx.lineCap = 'round'
        ctx.strokeStyle = smoke

        for (let strand = 0; strand < 3; strand++) {
          ctx.beginPath()
          for (let step = 0; step <= 16; step++) {
            const t = trail + (head - trail) * step / 16
            const position = point(t)
            const curl = Math.sin(t * 15 + strand * 2) * (1 - step / 16)
            const x = position.x + curl * 9
            const y = position.y + curl * 6
            if (step === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.globalAlpha = fade * (0.25 - strand * 0.055)
          ctx.lineWidth = 9 - strand * 2.5
          ctx.stroke()
        }

        ctx.fillStyle = spark
        for (let i = 0; i < 12; i++) {
          const t = head - (i + 1) * 0.016
          if (t <= 0) continue
          const position = point(t)
          const angle = i * 2.4 + head * 5
          const distance = 6 + (i % 5) * 3
          ctx.globalAlpha = fade * (1 - i * 0.055)
          ctx.beginPath()
          ctx.arc(position.x + Math.cos(angle) * distance, position.y + Math.sin(angle) * distance, i % 4 === 0 ? 2 : 1, 0, Math.PI * 2)
          ctx.fill()
        }

        const position = point(head)
        const size = 34 + 38 * Math.sin(Math.PI * progress) + 14 * progress
        const spriteWidth = size * sprite.naturalWidth / sprite.naturalHeight
        ctx.save()
        ctx.translate(position.x, position.y)
        ctx.scale(-1, 1)
        ctx.globalAlpha = Math.min(1, progress * 12)
        ctx.drawImage(sprite, -spriteWidth / 2, -size / 2, spriteWidth, size)
        ctx.restore()
        ctx.globalAlpha = 1
        frame = requestAnimationFrame(draw)
      }
      frame = requestAnimationFrame(draw)
    }

    return () => {
      stop()
      motion.removeEventListener('change', stop)
      window.removeEventListener('resize', stop)
      window.visualViewport?.removeEventListener('resize', stop)
    }
  }, [launcherRef, dialogRef])

  return <canvas ref={canvasRef} className="genie-opening" aria-hidden="true" />
}
