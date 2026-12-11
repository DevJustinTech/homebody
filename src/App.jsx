import { useEffect, useRef, useState } from 'react'
import Nav from './components/Nav.jsx'
import { MotionContext } from './lib/motion.js'
import { parseRoute, useRoute, useScrollTop } from './lib/router.jsx'
import { useStore } from './lib/store.js'
import Home from './views/Home.jsx'
import Library from './views/Library.jsx'
import CustomExerciseEditor from './views/CustomExerciseEditor.jsx'
import ExerciseDetail from './views/ExerciseDetail.jsx'
import Plan from './views/Plan.jsx'
import RoutineEditor from './views/RoutineEditor.jsx'
import SessionFinder from './views/SessionFinder.jsx'
import SessionSheet from './views/SessionSheet.jsx'
import Programs from './views/Programs.jsx'
import ProgramDetail from './views/ProgramDetail.jsx'
import Player from './views/Player.jsx'
import Progress from './views/Progress.jsx'
import Settings from './views/Settings.jsx'

function useResolvedTheme(theme) {
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches,
  )

  useEffect(() => {
    if (!window.matchMedia) return
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystemDark(query.matches)
    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [])

  return theme === 'system' ? (systemDark ? 'dark' : 'light') : theme
}

function NotFound() {
  return (
    <div className="page empty-state">
      <p className="eyebrow">404</p>
      <h1>This room is empty.</h1>
      <p>The page you asked for does not exist. The library does.</p>
      <a href="#/library" className="btn btn-primary">Back to the library</a>
    </div>
  )
}

export default function App() {
  const path = useRoute()
  const { settings } = useStore()
  const theme = useResolvedTheme(settings.theme)
  const { page, parts, param, sub } = parseRoute(path)
  const routeReady = useRef(false)
  useScrollTop(path)

  // A hash route swap replaces the page without a browser navigation, so send
  // focus to the new page heading. Skip the first render: a direct load is
  // already announced by the browser.
  useEffect(() => {
    if (!routeReady.current) {
      routeReady.current = true
      return
    }
    const heading = document.querySelector('main h1')
    if (!heading) return
    heading.setAttribute('tabindex', '-1')
    heading.focus({ preventScroll: true })
  }, [path])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#121210' : '#f3f1ea')
  }, [theme])

  const immersive = page === 'play' || page === 'quick' || page === 'print'

  let view
  switch (page) {
    case 'home':
      view = <Home />
      break
    case 'library':
      view =
        param === 'custom' ? (
          <CustomExerciseEditor key={sub || 'new'} id={sub || 'new'} />
        ) : (
          <Library />
        )
      break
    case 'exercise':
      view = <ExerciseDetail id={param} />
      break
    case 'plan':
      view =
        param === 'routine' ? (
          <RoutineEditor key={sub || 'new'} id={sub || 'new'} />
        ) : (
          <Plan />
        )
      break
    case 'find':
      view = <SessionFinder />
      break
    case 'print':
      view = <SessionSheet kind={param} id={sub} sessionId={parts[3]} />
      break
    case 'programs':
      view = <Programs />
      break
    case 'program':
      view = <ProgramDetail id={param} />
      break
    case 'progress':
      view = <Progress />
      break
    case 'settings':
      view = <Settings />
      break
    case 'quick':
      view = <Player key={path} mode="quick" param={param} />
      break
    case 'play':
      view = <Player key={path} mode={parts[1]} param={parts[2]} sub={parts[3]} />
      break
    default:
      view = <NotFound />
  }

  return (
    <MotionContext.Provider value={settings.reduceMotion}>
      <div className="app">
        {!immersive && <Nav path={path} />}
        <main id="main">{view}</main>
        {!immersive && (
          <footer className="page site-foot">
            <span>homebody</span>
            <span>Strong where you are.</span>
            <span>No account. No tracking.</span>
          </footer>
        )}
      </div>
    </MotionContext.Provider>
  )
}
