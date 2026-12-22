import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { buildRefuge } from '@/lib/sceneRefuge'
import './SceneRefuge.css'

// abscisse (sur 1440) qui doit rester visible quand l'ecran est etroit
const FOCUS = 1050

export function SceneRefuge({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const { layers, css } = useMemo(buildRefuge, [])

  // cadre la scene 1440x800 : bas ancre, fenetre centree sur le refuge en portrait
  useEffect(() => {
    const el = root.current
    if (!el) return
    const frame = () => {
      const { clientWidth: cw, clientHeight: ch } = el
      if (!cw || !ch) return
      const ar = cw / ch
      let box: string
      if (ar < 1440 / 800) {
        const w = 800 * ar
        const x = Math.max(0, Math.min(1440 - w, FOCUS - w / 2))
        box = `${x.toFixed(1)} 0 ${w.toFixed(1)} 800`
      } else {
        const h = 1440 / ar
        box = `0 ${(800 - h).toFixed(1)} 1440 ${h.toFixed(1)}`
      }
      el.querySelectorAll('svg.lp-svg').forEach((svg) => svg.setAttribute('viewBox', box))
    }
    frame()
    const observer = new ResizeObserver(frame)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={root} className="rh-scene">
      <style>{css}</style>
      {layers.map((l) => (
        <svg
          key={l.id}
          className={`lp-svg ${l.className}`}
          viewBox="0 0 1440 800"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
          focusable="false"
          dangerouslySetInnerHTML={{ __html: l.svg }}
        />
      ))}
      <div className="rh-panel">{children}</div>
    </div>
  )
}
