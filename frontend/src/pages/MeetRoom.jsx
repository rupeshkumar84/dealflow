import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api'

const JITSI = 'https://meet.jit.si'
const ROOM_OK = /^[a-z0-9]{8,40}$/

/**
 * Public video room (no login needed to join, like any meeting link).
 * Video and audio are provided by Jitsi Meet; DealFlow only creates the private room name.
 */
export default function MeetRoom() {
  const { roomId } = useParams()
  const nav = useNavigate()
  const token = localStorage.getItem('token')
  const [name, setName] = useState('')
  const [inCall, setInCall] = useState(false)
  const [copied, setCopied] = useState(false)

  // Logged-in users: use the business name as the display name
  useEffect(() => {
    if (token) api.get('/profile/me').then(r => setName(r.data.businessName)).catch(() => {})
  }, [token])

  if (!ROOM_OK.test(roomId || '')) {
    return <div className="page"><div className="card empty"><h3>Invalid meeting link</h3><p>Ask the host to send the invite link again.</p></div></div>
  }

  const room = `dealflow-${roomId}`
  const who = encodeURIComponent(JSON.stringify(name.trim() || 'Guest'))
  const embedUrl = `${JITSI}/${room}#userInfo.displayName=${who}&config.prejoinPageEnabled=false&config.disableDeepLinking=true`
  const link = `${window.location.origin}/meet/${roomId}`

  const copy = async () => {
    try { await navigator.clipboard.writeText(link) } catch { window.prompt('Copy this invite link:', link) }
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }
  const leave = () => nav(token ? '/meetings' : '/login')

  if (!inCall) {
    return (
      <div className="page" style={{ maxWidth: 520 }}>
        <div className="card">
          <h2 style={{ marginBottom: 0 }}>📹 Join video meeting</h2>
          <p className="muted">Your browser will ask for camera and microphone access when you join.</p>
          <label>Your name<input value={name} onChange={e => setName(e.target.value)} placeholder="Business or person name" /></label>
          <button onClick={() => setInCall(true)}>Join video call</button>
          <button className="link" onClick={() => window.open(`${JITSI}/${room}#userInfo.displayName=${who}`, '_blank', 'noopener')}>
            Open in a new tab instead
          </button>
          <button className="link" onClick={copy}>{copied ? '✓ Link copied' : '🔗 Copy invite link'}</button>
          <small className="muted">
            Anyone with this link can join, so share it only with the person you want to meet.
            Video is provided by Jitsi Meet. DealFlow does not record or store calls.
          </small>
          <button className="link" onClick={leave}>← {token ? 'Back to meetings' : 'Back to login'}</button>
        </div>
      </div>
    )
  }

  return (
    <div className="roomwrap">
      <div className="roombar">
        <b>📹 DealFlow video meeting</b>
        <span className="spacer" />
        <button className="ghost" onClick={copy}>{copied ? '✓ Copied' : '🔗 Copy invite link'}</button>
        <button className="ghost" onClick={() => window.open(`${JITSI}/${room}`, '_blank', 'noopener')}>↗ New tab</button>
        <button className="leavebtn" onClick={() => { setInCall(false); leave() }}>Leave</button>
      </div>
      <iframe className="roomframe" title="Video meeting" src={embedUrl}
        allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write" />
    </div>
  )
}
