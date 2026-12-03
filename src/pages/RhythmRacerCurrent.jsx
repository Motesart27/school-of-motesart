import { Link, useLocation } from 'react-router-dom'
import { canOpenRhythmGame, rhythmPlayerUrl } from '../game/rhythmRacer/currentRelease.js'
import './RhythmRacerCurrent.css'

export default function RhythmRacerCurrent() {
  const { search, hash } = useLocation()

  if (!canOpenRhythmGame(search, hash)) {
    return (
      <main className="rr-current rr-current-hold">
        <h1>Rhythm Racer homework</h1>
        <p>This version is available for Game practice. Your teacher’s assigned rhythm exercise is awaiting curriculum support.</p>
        <p>Return to Homework to see your assignment and other available activities.</p>
        <Link to="/homework">Back to Homework</Link>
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
