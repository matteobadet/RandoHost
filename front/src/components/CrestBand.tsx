import { useMemo } from 'react'
import { buildCretes } from '@/lib/sceneCretes'

export function CrestBand() {
  const { svg, css } = useMemo(buildCretes, [])

  return (
    <div className="mt-auto -mx-3 -mb-3 pointer-events-none">
      <style>{css}</style>
      <svg
        className="lp-svg block w-full"
        viewBox="0 0 224 100"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    </div>
  )
}
