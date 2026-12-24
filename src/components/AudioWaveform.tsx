import { useEffect, useRef } from 'react'
import { engine, formatTime } from '../audio/engine'
import type { Recipe } from '../types'

interface Props {
  trackKey: string
  recipe: Recipe
  height?: number
}

export default function AudioWaveform({ trackKey, recipe, height = 40 }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const timeRef = useRef<HTMLSpanElement>(null)
  const dragging = useRef(false)
  const energy = engine.pattern_(trackKey, recipe).energy
  const total = engine.duration(recipe)

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const ctx = c.getContext('2d')!
    let raf = 0
    const bars = 72
    const draw = () => {
      const dpr = window.devicePixelRatio || 1
      const w = c.clientWidth
      const h = c.clientHeight
      if (c.width !== w * dpr) {
        c.width = w * dpr
        c.height = h * dpr
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const current = engine.key === trackKey
      const prog = current ? engine.progress() : 0
      const bw = w / bars
      const top = 0
      const area = h - top
      const barW = Math.max(1.5, bw * 0.42)
      for (let i = 0; i < bars; i++) {
        const e = energy[Math.floor((i / bars) * energy.length)]
        const bh = Math.max(3, e * (area - 4))
        const x = i * bw + (bw - barW) / 2
        const played = i / bars < prog
        ctx.fillStyle = played ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.18)'
        const y = top + (area - bh) / 2
        if (typeof ctx.roundRect === 'function') {
          ctx.beginPath()
          ctx.roundRect(x, y, barW, bh, barW / 2)
          ctx.fill()
        } else ctx.fillRect(x, y, barW, bh)
      }
      if (current) {
        const px = Math.round(prog * w)
        ctx.save()
        ctx.shadowColor = 'rgba(255, 255, 255, 0.8)'
        ctx.shadowBlur = 6
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(px - 1, 0, 2, h)
        ctx.restore()
      }
      if (timeRef.current) timeRef.current.textContent = `${formatTime(prog * total)} / ${formatTime(total)}`
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [trackKey, energy, total])

  const seekFrom = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect()
    const f = (e.clientX - r.left) / r.width
    if (engine.key === trackKey) engine.seek(f)
    else engine.play(trackKey, recipe, Math.max(0, Math.min(0.999, f)))
  }

  return (
    <div data-nodrag className="flex flex-col gap-1.5">
      <canvas
        ref={canvas}
        className="w-full cursor-pointer touch-none"
        style={{ height }}
        onPointerDown={e => {
          e.stopPropagation()
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          seekFrom(e)
        }}
        onPointerMove={e => dragging.current && seekFrom(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      />
      <div className="meta flex justify-between text-white/55">
        <span ref={timeRef}>0:00 / {formatTime(total)}</span>
        <span>Loop ×8</span>
      </div>
    </div>
  )
}
