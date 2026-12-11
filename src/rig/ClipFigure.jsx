import { useEffect, useState } from 'react'
import ExerciseFigure, { usePrefersReducedMotion } from './ExerciseFigure.jsx'
import { useForceStill } from '../lib/motion.js'
import { clipFor } from './clips.js'

// The app flips themes with html[data-theme]; the baked clips come in one ink
// colour per theme, so follow the attribute instead of loading both.
function useDocumentTheme() {
  const [theme, setTheme] = useState(
    () => (typeof document !== 'undefined' && document.documentElement.dataset.theme) || 'light',
  )
  useEffect(() => {
    const el = document.documentElement
    const sync = () => setTheme(el.dataset.theme || 'light')
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(el, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])
  return theme
}

/**
 * Animated WebP demonstration for the exercises that have a baked 3D clip.
 * Renders nothing when the exercise has none, so callers can fall back to the
 * SVG rig.
 */
export default function ClipFigure({ exercise, playing = true, className = '', title }) {
  const clip = clipFor(exercise)
  const reduced = usePrefersReducedMotion()
  const forceStill = useForceStill()
  const theme = useDocumentTheme()
  const [clipFailedFor, setClipFailedFor] = useState('')
  const [allFailedFor, setAllFailedFor] = useState('')

  const moving = Boolean(clip) && playing && !reduced && !forceStill
  const root = `${import.meta.env.BASE_URL}anim3d/clips/${clip ?? 'none'}`
  const stillSrc = `${root}-still-${theme}.webp`
  const primary = `${root}${moving ? '' : '-still'}-${theme}.webp`

  if (!clip) return null

  // The clip is the preferred demonstration, but it is cached on first view.
  // Offline, or with storage cleared, fall back to the still frame that the
  // service worker precaches, then to the hand-drawn rig if even that is gone.
  if (allFailedFor === `${primary}|${stillSrc}`) {
    return (
      <ExerciseFigure
        exercise={exercise}
        playing={playing}
        mat={false}
        className={className}
        title={title}
      />
    )
  }

  const src = clipFailedFor === primary ? stillSrc : primary

  return (
    <div className={'exfig clipfig ' + className}>
      <img
        src={src}
        alt={title || exercise?.name || 'Exercise demonstration'}
        width="640"
        height="480"
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => {
          if (src !== stillSrc) setClipFailedFor(primary)
          else setAllFailedFor(`${primary}|${stillSrc}`)
        }}
      />
    </div>
  )
}
