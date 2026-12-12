import { useCallback, useEffect, useRef, useState } from 'react'
import api, { errMsg, CATEGORIES, prettyCat } from '../api'
import { listen, parseListing, speak, speechSupported } from '../voice'
import MicButton from '../components/MicButton'

const empty = { type: 'NEED', title: '', description: '', category: 'IT_SERVICES', city: '', tags: '' }

export default function Listings() {
  const [items, setItems] = useState([])
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [listening, setListening] = useState(false)
  const stopRef = useRef(null)

  const load = () => api.get('/listings/mine').then(r => setItems(r.data))
  useEffect(() => { load() }, [])

  // Fill the form from a voice draft (from the floating assistant or the mic button here)
  const applyDraft = useCallback(d => {
    setForm({ ...empty, type: d.type, title: d.title, category: d.category, city: d.city, tags: d.tags.join(', ') })
    setInfo('Filled by voice. Please check the details, then press Post.')
  }, [])

  useEffect(() => {
    const read = () => {
      const raw = sessionStorage.getItem('voiceDraft')
      if (raw) { sessionStorage.removeItem('voiceDraft'); applyDraft(JSON.parse(raw)) }
    }
    read()
    window.addEventListener('voice-draft', read)
    return () => window.removeEventListener('voice-draft', read)
  }, [applyDraft])

  const set = k => e => setForm({ ...form, [k]: e.target.value })

  // Dictation: words spoken next to a field are added to that field.
  // Uses the functional form of setForm because one dictation can deliver several phrases.
  const dictate = (k, kind) => t => setForm(f => {
    const prev = f[k]
    if (kind === 'tags') {
      const add = t.toLowerCase().replace(/\./g, '').split(/\s*(?:,|\band\b|\bcomma\b)\s*/).map(x => x.trim()).filter(Boolean).join(', ')
      return { ...f, [k]: prev ? `${prev}, ${add}` : add }
    }
    if (kind === 'city') return { ...f, [k]: t.replace(/[.,]/g, '').replace(/\b\w/g, c => c.toUpperCase()) }
    // New phrase = new sentence: add a full stop if needed and start with a capital letter
    const cap = t.charAt(0).toUpperCase() + t.slice(1)
    return { ...f, [k]: prev ? `${prev}${/[.!?]\s*$/.test(prev) ? '' : '.'} ${cap}` : cap }
  })

  const speakForm = () => {
    setError(''); setInfo('Listening... say e.g. “I need a web developer in Pune”')
    setListening(true)
    stopRef.current = listen({
      onResult: t => { applyDraft(parseListing(t)); speak('Form filled. Please check and press Post.') },
      onEnd: () => setListening(false),
      onError: e => { setListening(false); setInfo(''); setError(e === 'not-allowed' ? 'Microphone is blocked. Allow it in the address bar.' : `Voice error: ${e}`) },
    })
  }

  const submit = async e => {
    e.preventDefault()
    setError(''); setInfo('')
    try {
      await api.post('/listings', { ...form, tags: form.tags.split(',').map(t => t.trim()).filter(Boolean) })
      setForm(empty); load()
      setInfo('Posted! Check your Matches page to see who matches.')
    } catch (err) { setError(errMsg(err)) }
  }

  const toggle = l => api.put(`/listings/${l.id}`, { ...l, active: !l.active }).then(load)
  const remove = l => window.confirm('Delete this listing?') && api.delete(`/listings/${l.id}`).then(load)

  const needs = items.filter(l => l.type === 'NEED').length
  const offers = items.filter(l => l.type === 'OFFER').length
  const active = items.filter(l => l.active).length

  return (
    <>
      <h2>My Needs &amp; Offers</h2>
      <div className="stats">
        <div className="stat"><b>{needs}</b><span>Needs posted</span></div>
        <div className="stat"><b>{offers}</b><span>Offers posted</span></div>
        <div className="stat"><b>{active}</b><span>Active (used for matching)</span></div>
      </div>

      <div className="two">
        <form onSubmit={submit} className="card">
          <h3>Post a Need or Offer</h3>
          <button type="button" className={`voicebtn ${listening ? 'live' : ''}`} onClick={() => listening ? stopRef.current?.() : speechSupported() ? speakForm() : setError('Voice needs Google Chrome or Microsoft Edge.')}>
            {listening ? '■ Listening... tap to stop' : '🎤 Fill by voice'}
          </button>
          <small className="muted">Say: “I need a web developer in Pune” or “We offer SEO services in Mumbai”</small>
          <div className="seg">
            {['NEED', 'OFFER'].map(t => (
              <button type="button" key={t} className={form.type === t ? 'on' : ''} onClick={() => setForm({ ...form, type: t })}>
                {t === 'NEED' ? 'I need' : 'I offer'}
              </button>
            ))}
          </div>
          <label><span className="lbl">Title <MicButton onText={dictate('title')} label="Speak title" /></span>
            <input required value={form.title} onChange={set('title')} placeholder="e.g. Need a website for my shop" /></label>
          <label><span className="lbl">Details <MicButton onText={dictate('description')} label="Speak details" /></span>
            <textarea rows={4} value={form.description} onChange={set('description')} placeholder="Tap Speak and describe what you need or offer. You can also type." /></label>
          <label>Category
            <select value={form.category} onChange={set('category')}>
              {CATEGORIES.map(c => <option key={c} value={c}>{prettyCat(c)}</option>)}
            </select>
          </label>
          <label><span className="lbl">City <MicButton onText={dictate('city', 'city')} label="Speak city" /></span>
            <input required value={form.city} onChange={set('city')} /></label>
          <label><span className="lbl">Tags (max 10) <MicButton onText={dictate('tags', 'tags')} label="Speak tags" /></span>
            <input value={form.tags} onChange={set('tags')} placeholder="react, web, seo  (say: react and web and seo)" /></label>
          {info && <div className="ok">{info}</div>}
          {error && <div className="error">{error}</div>}
          <button>Post</button>
        </form>

        <div>
          <h3 style={{ marginBottom: 12 }}>My listings</h3>
          {items.length === 0 && <div className="card empty">Nothing posted yet. Use the form or the 🎤 button.</div>}
          {items.map(l => (
            <div key={l.id} className={`card small ${l.active ? '' : 'paused'}`}>
              <div><span className={`badge ${l.type}`}>{l.type}</span> <b>{l.title}</b> {!l.active && <span className="badge paused-badge">PAUSED</span>}</div>
              <div className="muted">{prettyCat(l.category)} · 📍 {l.city}</div>
              <div>{l.tags.map(t => <span key={t} className="tag">{t}</span>)}</div>
              <div className="row">
                <button className="link" onClick={() => toggle(l)}>{l.active ? 'Pause' : 'Resume'}</button>
                <button className="link danger" onClick={() => remove(l)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
