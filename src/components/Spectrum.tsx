import { useEffect, useRef } from 'react'
import { engine } from '../audio/engine'

/** Live spectrum drawn over the cover, in the cover's own ink color. */
export default function Spectrum({ trackKey, color, className = '' }: { trackKey: string; color: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')!
    let raf = 0
    let data: Uint8Array | null = null
    const draw = () => {
      const w = c.clientWidth
      const h = c.clientHeight
      const dpr = window.devicePixelRatio || 1
      if (c.width !== w * dpr) {
        c.width = w * dpr
        c.height = h * dpr
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      if (engine.key === trackKey && engine.playing && engine.analyser) {
        data ??= new Uint8Array(engine.analyser.frequencyBinCount)
        engine.analyser.getByteFrequencyData(data)
        const n = 40
        const bw = w / n
        for (let i = 0; i < n; i++) {
          const v = data[Math.floor(Math.pow(i / n, 1.6) * data.length * 0.8)] / 255
          const bh = v * h * 0.62
          ctx.globalAlpha = 0.75
          ctx.fillStyle = color
          const segs = Math.floor(bh / 4)
          for (let s = 0; s < segs; s++) ctx.fillRect(i * bw + 1, h - (s + 1) * 4, bw - 2, 2)
          ctx.globalAlpha = 1
        }
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [trackKey, color])

  return <canvas ref={ref} className={`pointer-events-none ${className}`} />
}
