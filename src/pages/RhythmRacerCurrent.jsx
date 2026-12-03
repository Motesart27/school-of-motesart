import { useEffect, useRef } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { canOpenRhythmGame, rhythmPlayerUrl } from '../game/rhythmRacer/currentRelease.js'
import { rhythmHomeworkCardForRoute } from '../game/rhythmRacer/homeworkCards.js'
import './RhythmRacerCurrent.css'

export default function RhythmRacerCurrent() {
  const { pathname, search, hash } = useLocation()

  const navigate = useNavigate()
  const player = useRef(null)
  useEffect(() => {
    function openAcademic(event) {
      if (player.current && event.source === player.current.contentWindow &&
          event.data?.type === 'som:open-academic' && event.data.lane === 'rhythm') {
        navigate('/academic-practice#rhythm')
      }
    }
    window.addEventListener('message', openAcademic)
    return () => window.removeEventListener('message', openAcademic)
  }, [navigate])

  if (search === '?mode=academic' && !hash) return <Navigate to="/academic-practice#rhythm" replace />
  if (!canOpenRhythmGame(search, hash)) {
    const homework = rhythmHomeworkCardForRoute(pathname + search + hash)
    return (
      <main className="rr-current rr-current-hold">
        <h1>Rhythm Racer homework</h1>
        {homework && <section aria-label="Homework card instructions">
          <h2>{homework.title}</h2>
          <p>{homework.desc}</p>
        </section>}
        <p>Saving this rhythm exercise for teacher review is currently unavailable. You can return to Homework or play a separate, ungraded warm-up.</p>
        <Link to="/homework" state={homework ? { homeworkCardId: homework.id } : null}>Back to Homework</Link>
        <Link to="/academic-practice#rhythm" target="_blank" rel="noopener noreferrer">Practice the Silent Night rhythm · ungraded</Link>
        <Link to="/rhythm-racer?mode=game" target="_blank" rel="noopener noreferrer">Open ungraded warm-up in a new tab</Link>
      </main>
    )
  }

  return (
    <main className="rr-current">
      <nav aria-label="Game navigation">
        <Link to="/games">Back to Games</Link>
        <Link to="/academic-practice#rhythm">Academic · Silent Night rhythm</Link>
      </nav>
      <iframe ref={player} referrerPolicy="no-referrer" title="Rhythm Racer Progressive Notation v0.9.1" src={rhythmPlayerUrl} sandbox="allow-scripts" allow="autoplay" />
    </main>
  )
}
