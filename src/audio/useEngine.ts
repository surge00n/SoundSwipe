import { useEffect, useState } from 'react'
import { engine } from './engine'

export function useEngine() {
  const [state, setState] = useState({ key: engine.key, playing: engine.playing })
  useEffect(() => {
    setState({ key: engine.key, playing: engine.playing })
    return engine.subscribe(setState)
  }, [])
  return state
}

export function useProgress(active: boolean) {
  const [p, setP] = useState(0)
  useEffect(() => {
    if (!active) return
    let raf = 0
    const loop = () => {
      setP(engine.progress())
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [active])
  return active ? p : 0
}
