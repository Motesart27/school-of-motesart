import { Link, useLocation } from 'react-router-dom'
import { canOpenRhythmGame, rhythmPlayerUrl } from '../game/rhythmRacer/currentRelease.js'
import { rhythmHomeworkCardForRoute } from '../game/rhythmRacer/homeworkCards.js'
import './RhythmRacerCurrent.css'

export default function RhythmRacerCurrent() {
  const { pathname, search, hash } = useLocation()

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
        <Link to="/rhythm-racer?mode=game" target="_blank" rel="noopener noreferrer">Open ungraded warm-up in a new tab</Link>
      </main>
    )
  }

  return (
    <main className="rr-current">
      <nav aria-label="Game navigation"><Link to="/games">Back to Games</Link></nav>
      <iframe title="Rhythm Racer Progressive Notation v0.9" src={rhythmPlayerUrl} sandbox="allow-scripts" allow="autoplay" />
    </main>
  )
}
