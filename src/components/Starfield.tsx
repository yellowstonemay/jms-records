import { useEffect, useRef } from 'react'

type Star = { x: number; y: number; r: number; a: number; speed: number }

/** Slow drifting starfield for the hero — pure canvas, no assets, honours reduced motion. */
export function Starfield({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width = 0
    let height = 0
    let stars: Star[] = []
    let frame = 0

    const build = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      const count = Math.round((width * height) / 5200)
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.5 + 0.25,
        a: Math.random() * 0.6 + 0.15,
        speed: Math.random() * 0.14 + 0.02,
      }))
    }

    const draw = () => {
      context.clearRect(0, 0, width, height)
      for (const star of stars) {
        context.beginPath()
        context.fillStyle = `rgba(214, 233, 255, ${star.a})`
        context.arc(star.x, star.y, star.r, 0, Math.PI * 2)
        context.fill()
        if (!reduced) {
          star.y -= star.speed
          if (star.y < -2) {
            star.y = height + 2
            star.x = Math.random() * width
          }
        }
      }
      if (!reduced) frame = window.requestAnimationFrame(draw)
    }

    build()
    draw()

    const onResize = () => {
      build()
      if (reduced) draw()
    }
    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('resize', onResize)
      window.cancelAnimationFrame(frame)
    }
  }, [])

  return <canvas ref={canvasRef} className={`starfield ${className}`} aria-hidden />
}
