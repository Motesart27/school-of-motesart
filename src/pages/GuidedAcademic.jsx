import { Link, Navigate, useLocation } from 'react-router-dom'
import './RhythmRacerCurrent.css'

const lanes = { '#pitch': 'Find the Note', '#bass': 'Find the Note bass',
  '#melody': 'Silent Night melody', '#rhythm': 'Rhythm Racer timing' }

export default function GuidedAcademic() {
  const { hash } = useLocation()
  const lane = Object.hasOwn(lanes, hash) ? hash : '#pitch'
  const rhythm = lane === '#rhythm'
  // General pitch/bass ear training starts from C major for everybody.
  // A song-specific class route requires an authenticated assigned curriculum;
  // the URL alone must never substitute a student's music.
  if (lane === '#pitch' || lane === '#bass') return <Navigate to="/game?mode=academic" replace />
  if (lane === '#melody') return <Navigate to="/homework" replace />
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
