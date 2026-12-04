import { useLayoutEffect, useRef, type RefObject } from 'react'

const glintDuration = 150
const flightDuration = 880
const takeoffEnd = 0.16
const orbitEnd = 0.80

type Props = {
  launcherRef: RefObject<HTMLButtonElement | null>
  dialogRef: RefObject<HTMLDivElement | null>
}

type Point = { x: number; y: number }
type FlightPoint = Point & { depth: number; size: number }

function center(rect: DOMRect): Point {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

function interpolate(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function curve(from: Point, control: Point, to: Point, t: number) {
  return {
    x: interpolate(interpolate(from.x, control.x, t), interpolate(control.x, to.x, t), t),
    y: interpolate(interpolate(from.y, control.y, t), interpolate(control.y, to.y, t), t),
  }
}

function makeFlight(bounds: DOMRect, from: Point, to: Point, side: number) {
  const middle = center(bounds)
  const radius = bounds.width / 2 + 20
  const lift = Math.min(115, bounds.height * 0.25)
  const tilt = Math.min(58, bounds.height * 0.13)

  function orbit(turn: number): FlightPoint {
    const theta = 0.75 + 2 * Math.PI * turn
    const across = Math.cos(theta)
    const depth = Math.sin(theta)
    const perspective = 1 + depth * 0.11
    return {
      x: middle.x + across * radius * side * perspective,
      y: middle.y + (depth * lift - across * tilt) * perspective,
      depth,
      size: 57 + depth * 16,
    }
  }

  const gate = orbit(0)
  const liftOff = { x: from.x + side * 24, y: from.y - 100 }
  const towardHeader = { x: gate.x + side * 28, y: Math.max(26, bounds.top - 85) }
  return (progress: number): FlightPoint => {
    if (progress < takeoffEnd) {
      const t = progress / takeoffEnd
      return { ...curve(from, liftOff, gate, t), depth: gate.depth, size: interpolate(30, gate.size, t) }
    }
    if (progress < orbitEnd) return orbit((progress - takeoffEnd) / (orbitEnd - takeoffEnd))

    const t = 1 - ((1 - progress) / (1 - orbitEnd)) ** 2
    return { ...curve(gate, towardHeader, to, t), depth: gate.depth, size: interpolate(gate.size, 48, t) }
  }
}

export default function GenieOpening({ launcherRef, dialogRef }: Props) {
  const frontRef = useRef<HTMLCanvasElement>(null)
  const backRef = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const front = frontRef.current
    const back = backRef.current
    const dialog = dialogRef.current
    const lamp = launcherRef.current?.querySelector('.genie-mark')
    if (motion.matches || !front || !back || !dialog || !lamp) return

    const frontContext = front.getContext('2d')
    const backContext = back.getContext('2d')
    if (!frontContext || !backContext) return

    const sprite = new window.Image()
    sprite.src = '/genie-flight.webp'
    const root = document.documentElement
    const side = root.dir === 'rtl' ? -1 : 1
    const theme = getComputedStyle(root)
    const smoke = theme.getPropertyValue('--cd-accent').trim()
    const spark = theme.getPropertyValue('--cd-warn').trim()

    let frame = 0
    let delay = 0
    function stop() {
      window.clearTimeout(delay)
      cancelAnimationFrame(frame)
      dialog?.removeAttribute('data-genie-flight')
      for (const canvas of [front, back]) {
        if (!canvas) continue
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
      const portrait = dialog?.querySelector('.genie-portrait')
      if (!portrait || !dialog || !lamp || !front || !back || !frontContext || !backContext || !sprite.complete || !sprite.naturalWidth) {
        stop()
        return
      }

      const from = center(lamp.getBoundingClientRect())
      const to = center(portrait.getBoundingClientRect())
      const bounds = dialog.getBoundingClientRect()
      const flight = makeFlight(bounds, from, to, side)
      const padding = 82
      const left = Math.max(0, Math.min(from.x, bounds.left) - padding)
      const top = Math.max(0, Math.min(from.y, bounds.top) - padding)
      const width = Math.min(window.innerWidth, Math.max(from.x, bounds.right) + padding) - left
      const height = Math.min(window.innerHeight, Math.max(from.y, bounds.bottom) + padding) - top
      if (width <= 0 || height <= 0) {
        stop()
        return
      }

      const scale = Math.min(window.devicePixelRatio || 1, 1.5)
      const layers = [{ canvas: back, context: backContext }, { canvas: front, context: frontContext }]
      for (const { canvas, context } of layers) {
        Object.assign(canvas.style, {
          left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`,
        })
        canvas.width = Math.ceil(width * scale)
        canvas.height = Math.ceil(height * scale)
        context.scale(scale, scale)
        context.lineCap = 'round'
      }

      function point(t: number) {
        const position = flight(t)
        return { ...position, x: position.x - left, y: position.y - top }
      }

      const start = performance.now()
      function draw(now: number) {
        if (!frontContext || !backContext) return
        const progress = Math.max(0, (now - start) / flightDuration)
        if (progress >= 1) {
          stop()
          return
        }

        for (const { context } of layers) context.clearRect(0, 0, width, height)
        const tail = Math.max(0, progress - 0.23)
        const fade = Math.sin(Math.PI * progress)
        let previous = point(tail)
        for (let step = 1; step <= 24; step++) {
          const t = interpolate(tail, progress, step / 24)
          const current = point(t)
          // Rear segments are naturally occluded by the dialog's opaque surface.
          const context = current.depth < 0 ? backContext : frontContext
          const strength = fade * (current.depth < 0 ? 0.48 : 1) * step / 24
          context.beginPath()
          context.moveTo(previous.x, previous.y)
          context.lineTo(current.x, current.y)
          context.strokeStyle = smoke
          context.globalAlpha = strength * 0.2
          context.lineWidth = 3 + step * 0.55
          context.stroke()
          context.globalAlpha = strength * 0.7
          context.lineWidth = 1 + step * 0.14
          context.stroke()
          previous = current
        }

        for (let i = 0; i < 10; i++) {
          const t = progress - (i + 1) * 0.017
          if (t <= 0) continue
          const position = point(t)
          const context = position.depth < 0 ? backContext : frontContext
          const angle = i * 2.4 + progress * 5
          const distance = 6 + (i % 5) * 3
          context.fillStyle = spark
          context.globalAlpha = fade * (1 - i * 0.065)
          context.beginPath()
          context.arc(position.x + Math.cos(angle) * distance, position.y + Math.sin(angle) * distance, i % 4 === 0 ? 2 : 1, 0, Math.PI * 2)
          context.fill()
        }

        const position = point(progress)
        const context = position.depth < 0 ? backContext : frontContext
        const spriteWidth = position.size * sprite.naturalWidth / sprite.naturalHeight
        context.save()
        context.translate(position.x, position.y)
        context.scale(-1, 1)
        context.globalAlpha = Math.min(1, progress * 13) * (position.depth < 0 ? 0.78 : 1)
        context.drawImage(sprite, -spriteWidth / 2, -position.size / 2, spriteWidth, position.size)
        context.restore()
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

  return (
    <>
      <canvas ref={backRef} className="genie-opening genie-opening-behind" aria-hidden="true" />
      <canvas ref={frontRef} className="genie-opening" aria-hidden="true" />
    </>
  )
}
