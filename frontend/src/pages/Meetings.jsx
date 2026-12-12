import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { errMsg } from '../api'

const inviteLink = roomId => `${window.location.origin}/meet/${roomId}`
const fmt = iso => (iso ? new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Instant call')
const empty = { title: '', when: '', guest: '' }

export default function Meetings() {
  const nav = useNavigate()
  const [items, setItems] = useState(null)
  const [partners, setPartners] = useState([])
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [copied, setCopied] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = () => api.get('/meetings').then(r => setItems(r.data)).catch(() => setItems([]))
  useEffect(() => {
    load()
    // Businesses you are matched with can be invited
    api.get('/matches').then(r => {
      const seen = new Map()
      r.data.forEach(x => seen.set(x.business.id, x.business.businessName))
      setPartners([...seen])
    }).catch(() => {})
  }, [])

  const create = async body => {
    setError(''); setInfo(''); setBusy(true)
    try { return (await api.post('/meetings', body)).data }
    catch (err) { setError(errMsg(err)); return null }
    finally { setBusy(false) }
  }

  const startInstant = async () => {
    const m = await create({ title: 'Instant video call' })
    if (m) nav(`/meet/${m.roomId}`)
  }

  const schedule = async e => {
    e.preventDefault()
    const m = await create({
      title: form.title,
      scheduledAt: form.when ? new Date(form.when).toISOString() : null,
      guestBusinessId: form.guest ? Number(form.guest) : null,
    })
    if (m) { setForm(empty); setInfo('Meeting created. Share the invite link, or just click "Join video call" when it is time.'); load() }
  }

  const copy = async m => {
    const text = inviteLink(m.roomId)
    try { await navigator.clipboard.writeText(text) } catch { window.prompt('Copy this invite link:', text) }
    setCopied(m.id); setTimeout(() => setCopied(null), 2000)
  }

  const remove = m => window.confirm('Delete this meeting?') && api.delete(`/meetings/${m.id}`).then(load)
  const set = k => e => setForm({ ...form, [k]: e.target.value })

  return (
    <>
      <h2>Meetings</h2>

      <div className="instant">
        <div>
          <h3>📹 Start a video call now</h3>
          <p>Opens a private video room. Copy the invite link and send it to your client. They can join from any phone or laptop, no account needed.</p>
        </div>
        <button onClick={startInstant} disabled={busy}>{busy ? 'Starting...' : 'Start video call'}</button>
      </div>

      <div className="two">
        <form onSubmit={schedule} className="card">
          <h3>Schedule a meeting</h3>
          <label>Title<input required value={form.title} onChange={set('title')} placeholder="e.g. Website project kickoff" /></label>
          <label>Date and time (optional)<input type="datetime-local" value={form.when} onChange={set('when')} /></label>
          <label>Invite a matched business (optional)
            <select value={form.guest} onChange={set('guest')}>
              <option value="">No one yet, I will share the link</option>
              {partners.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          {info && <div className="ok">{info}</div>}
          {error && <div className="error">{error}</div>}
          <button disabled={busy}>Create meeting</button>
        </form>

        <div>
          <h3 style={{ marginBottom: 12 }}>Your meetings</h3>
          {items === null && <p className="muted">Loading...</p>}
          {items && items.length === 0 && <div className="card empty">No meetings yet. Start a video call or schedule one.</div>}
          {items && items.map(m => (
            <div key={m.id} className="card small">
              <div>
                <span className={`badge ${m.role === 'HOST' ? 'OFFER' : 'NEED'}`}>{m.role === 'HOST' ? 'HOSTING' : 'INVITED'}</span>{' '}
                <b>{m.title}</b>
              </div>
              <div className="muted">
                🕒 {fmt(m.scheduledAt)} ·{' '}
                {m.role === 'HOST' ? (m.guestName ? `with ${m.guestName}` : 'link-only meeting') : `hosted by ${m.hostName}`}
              </div>
              <div className="row meetactions">
                <button className="meetbtn" onClick={() => nav(`/meet/${m.roomId}`)}>📹 Join video call</button>
                <button className="link" onClick={() => copy(m)}>{copied === m.id ? '✓ Copied' : '🔗 Copy invite link'}</button>
                {m.role === 'HOST' && <button className="link danger" onClick={() => remove(m)}>Delete</button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
