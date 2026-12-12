import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { prettyCat } from '../api'
import { matchesSummary, speak, stopSpeaking } from '../voice'

function MatchCard({ m }) {
  const nav = useNavigate()
  const [calling, setCalling] = useState(false)
  const meet = async () => {
    setCalling(true)
    try {
      const { data } = await api.post("/meetings", { title: `Meeting with ${m.business.businessName}`, guestBusinessId: m.business.id })
      nav(`/meet/${data.roomId}`)
    } catch { setCalling(false) }
  }
  const tone = m.score >= 80 ? 'high' : m.score >= 60 ? 'mid' : 'low'
  const site = m.business.website
  return (
    <div className="card match">
      <div className={`ring ${tone}`} style={{ '--p': m.score }}>
        <div><b>{m.score}</b><small>/ 100</small></div>
      </div>
      <div className="grow">
        <div className="muted">Your <span className={`badge ${m.mine.type}`}>{m.mine.type}</span> “{m.mine.title}”</div>
        <h3>{m.business.businessName}</h3>
        <div className="muted"><span className={`badge ${m.theirs.type}`}>{m.theirs.type}</span> {m.theirs.title} · {prettyCat(m.business.category)} · 📍 {m.business.city}</div>
        {m.theirs.description && <p style={{ margin: '8px 0 0' }}>{m.theirs.description}</p>}
        <div className="why">
          <b>✨ {m.label} — why it matched</b>
          {m.reasons.map((r, i) => (
            <div key={i} className="reason">
              <span>{r.text}</span>
              <span className="pts">+{r.points}</span>
              <div className="bar"><div style={{ width: `${(r.points / r.maxPoints) * 100}%` }} /></div>
            </div>
          ))}
        </div>
        <div className="contact">
          <button className="meetbtn" disabled={calling} onClick={meet}>📹 {calling ? "Starting..." : "Video meeting"}</button>
          {m.business.contactEmail && <a href={`mailto:${m.business.contactEmail}`}>✉ {m.business.contactEmail}</a>}
          {site && <a href={site.startsWith('http') ? site : `https://${site}`} target="_blank" rel="noreferrer">🌐 Website</a>}
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [matches, setMatches] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => { api.get('/matches').then(r => setMatches(r.data)).catch(() => setError(true)) }, [])

  if (error) return <p className="error">Could not load matches. Is the backend running?</p>
  if (!matches) return <p className="muted">Loading matches...</p>

  const best = matches.length ? Math.max(...matches.map(m => m.score)) : 0
  const partners = new Set(matches.map(m => m.business.businessName)).size

  return (
    <>
      <div className="dashhead">
        <h2>Your matches</h2>
        <div className="row">
          <button className="ghost" onClick={() => speak(matchesSummary(matches))}>🔊 Read top matches</button>
          <button className="ghost" onClick={stopSpeaking}>■ Stop</button>
        </div>
      </div>
      <div className="stats">
        <div className="stat"><b>{matches.length}</b><span>Total matches</span></div>
        <div className="stat"><b>{best}</b><span>Best score</span></div>
        <div className="stat"><b>{partners}</b><span>Businesses to talk to</span></div>
      </div>
      <div className="quick">
        <Link to="/listings" className="qcard"><i>🎤</i><b>Post by voice</b><span>Tap the mic and say “I need a web developer in Pune”</span></Link>
        <Link to="/listings" className="qcard"><i>🎯</i><b>Smart scoring</b><span>Category, tags and city, out of 100, with reasons</span></Link>
        <Link to="/profile" className="qcard"><i>🔒</i><b>Privacy first</b><span>Only business info is shared with matches</span></Link>
      </div>
      {matches.length === 0 && (
        <div className="card empty">
          <h3>No matches yet</h3>
          <p><Link to="/listings">Post a Need or Offer</Link> and make sure your <Link to="/profile">profile</Link> is filled in.</p>
        </div>
      )}
      {matches.map((m, i) => <MatchCard key={i} m={m} />)}
    </>
  )
}
