import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { prettyCat } from '../api'
import { applyTheme } from '../theme'
import { DRAFT_START, listen, matchesSummary, parseListing, speak, speechSupported, stopSpeaking } from '../voice'

const TIPS = [
  '“I need a web developer in Pune”',
  '“We offer SEO services in Mumbai”',
  '“Read my matches”',
  '“Show my needs and offers”',
  '“Open profile”   ·   “Log out”',
]

/** Floating mic button on every logged-in page. Speak a command or a Need/Offer. */
export default function VoiceAssistant() {
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState('')
  const [reply, setReply] = useState('')
  const stopRef = useRef(null)
  const supported = speechSupported()

  const say = text => { setReply(text); speak(text) }

  const handle = async raw => {
    const text = raw.toLowerCase().replace(/[.,!?]/g, '').trim()

    // 1) A spoken Need/Offer -> fill the post form
    if (DRAFT_START.test(text)) {
      const d = parseListing(raw)
      sessionStorage.setItem('voiceDraft', JSON.stringify(d))
      nav('/listings')
      setTimeout(() => window.dispatchEvent(new Event('voice-draft')), 50)
      say(`Got it. ${d.type === 'NEED' ? 'A need' : 'An offer'} in ${prettyCat(d.category)}${d.city ? ', city ' + d.city : ''}. Please check the form and press Post.`)
      return
    }
    // 2) Read matches aloud
    if (/\b(read|tell|speak|summary|summarise|summarize|top|best)\b/.test(text) && /match/.test(text)) {
      nav('/')
      try {
        const { data } = await api.get('/matches')
        say(matchesSummary(data))
      } catch { say('Sorry, I could not load your matches.') }
      return
    }
    // 3) Theme
    if (/(dark|night) mode/.test(text)) { applyTheme('dark'); say('Night mode on.'); return }
    if (/(light|day) mode/.test(text)) { applyTheme('light'); say('Day mode on.'); return }
    // 4) Meetings
    if (/(meeting|video call)/.test(text)) { nav('/meetings'); say('Opening your meetings.'); return }
    // 5) Navigation
    if (/\b(match|matches|dashboard|home)\b/.test(text)) { nav('/'); say('Opening your matches.'); return }
    if (/(listing|needs|offers|post)/.test(text)) { nav('/listings'); say('Opening your needs and offers.'); return }
    if (/profile/.test(text)) { nav('/profile'); say('Opening your profile.'); return }
    if (/(log ?out|sign out)/.test(text)) { localStorage.removeItem('token'); nav('/login'); say('Logged out.'); return }
    if (/(help|what can)/.test(text)) { say('You can say: I need a web developer in Pune. Or: read my matches. Or: open profile.'); return }

    say('Sorry, I did not get that. Try: I need a web developer in Pune, or: read my matches.')
  }

  const start = () => {
    setOpen(true); setHeard(''); setReply('Listening... speak now')
    stopSpeaking()
    setListening(true)
    stopRef.current = listen({
      onResult: t => { setHeard(t); handle(t) },
      onEnd: () => setListening(false),
      onError: e => {
        setListening(false)
        setReply(e === 'not-allowed' ? 'Microphone is blocked. Allow the mic in the browser address bar.'
          : e === 'no-speech' ? 'I did not hear anything. Try again.' : `Voice error: ${e}`)
      },
    })
  }

  const toggle = () => (listening ? (stopRef.current && stopRef.current()) : start())

  return (
    <>
      {open && (
        <div className="vpanel">
          <div className="vhead">
            <b>🎙 Voice assistant</b>
            <button className="link" onClick={() => { setOpen(false); stopSpeaking() }}>✕</button>
          </div>
          {!supported && <div className="error">Voice needs Google Chrome or Microsoft Edge.</div>}
          {heard && <div className="vheard">You: “{heard}”</div>}
          {reply && <div className="vreply">{reply}</div>}
          <div className="muted" style={{ fontSize: 13 }}>Try saying:</div>
          <ul className="vtips">{TIPS.map(t => <li key={t}>{t}</li>)}</ul>
          <small className="muted">Speech is processed by your browser’s speech service. DealFlow does not record or store audio.</small>
        </div>
      )}
      <button className={`fab ${listening ? 'live' : ''}`} onClick={toggle} title="Voice assistant" aria-label="Voice assistant">
        {listening ? '■' : '🎤'}
      </button>
    </>
  )
}
