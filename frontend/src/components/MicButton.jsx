import { useRef, useState } from 'react'
import { listen, speechSupported } from '../voice'

/**
 * Small mic button placed next to a form field.
 * Tap it, speak, and the words are passed to onText(text). Tap again to stop.
 */
export default function MicButton({ onText, label = 'Speak' }) {
  const [on, setOn] = useState(false)
  const [msg, setMsg] = useState('')
  const stopRef = useRef(null)

  const click = () => {
    if (on) { stopRef.current?.(); return }
    if (!speechSupported()) { setMsg('Use Chrome or Edge for voice'); return }
    setMsg('')
    setOn(true)
    stopRef.current = listen({
      continuous: true,
      onResult: t => onText(t.trim()),
      onEnd: () => setOn(false),
      onError: e => {
        setOn(false)
        setMsg(e === 'not-allowed' ? 'Mic blocked: allow it in the address bar' : e === 'no-speech' ? 'Did not hear anything' : `Voice error: ${e}`)
      },
    })
  }

  return (
    <span className="micwrap">
      <button type="button" className={`mic ${on ? 'live' : ''}`} onClick={click} title={on ? 'Tap to stop' : `${label} (tap and speak)`} aria-label={label}>
        {on ? '■ Listening...' : '🎤 Speak'}
      </button>
      {msg && <span className="micmsg">{msg}</span>}
    </span>
  )
}
