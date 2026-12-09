import { Link, Navigate, useLocation } from 'react-router-dom'
import './RhythmRacerCurrent.css'

const lanes = { '#pitch': 'Find the Note', '#bass': 'Find the Note bass',
  '#melody': 'Silent Night melody', '#rhythm': 'Rhythm Racer timing' }

export default function GuidedAcademic() {
  const { hash } = useLocation()
  const lane = Object.hasOwn(lanes, hash) ? hash : '#pitch'
  const rhythm = lane === '#rhythm'
  // Legacy links must open the song in the EXISTING Find the Note Academic game.
  if (lane === '#pitch' || lane === '#melody') return <Navigate to="/game?mode=academic&song=silent-night-c" replace />
  return (
    <main className="rr-current">
      <nav aria-label="Practice navigation">
        <Link to="/games">Back to Games</Link>
        <Link to={rhythm ? '/rhythm-racer' : '/game'}>Open Game mode</Link>
      </nav>
      <iframe title={lanes[lane] + ' · guided Academic practice'}
        src={'/games/academic/silent-night.html' + lane}
        allow="autoplay" sandbox="allow-scripts" referrerPolicy="no-referrer" />
    </main>
  )
}
