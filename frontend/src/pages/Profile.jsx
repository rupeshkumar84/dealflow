import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { errMsg, CATEGORIES, prettyCat } from '../api'
import MicButton from '../components/MicButton'

const empty = { businessName: '', description: '', category: 'IT_SERVICES', city: '', website: '', contactEmail: '' }

export default function Profile() {
  const nav = useNavigate()
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    api.get('/profile/me').then(r => setForm({ ...empty, ...Object.fromEntries(Object.entries(r.data).map(([k, v]) => [k, v ?? ''])) }))
      .catch(() => {}) // 404 = no profile yet
  }, [])

  const set = k => e => { setForm({ ...form, [k]: e.target.value }); setSaved(false) }

  const submit = async e => {
    e.preventDefault()
    setError('')
    try {
      await api.put('/profile/me', form)
      setSaved(true)
      setTimeout(() => nav('/listings'), 600)
    } catch (err) { setError(errMsg(err)) }
  }

  return (
    <form onSubmit={submit} className="card">
      <h2>Business profile</h2>
      <label>Business name<input required value={form.businessName} onChange={set('businessName')} /></label>
      <label><span className="lbl">What do you do?
        <MicButton label="Speak description" onText={t => { setForm(f => ({ ...f, description: f.description ? `${f.description} ${t}` : t.charAt(0).toUpperCase() + t.slice(1) })); setSaved(false) }} /></span>
        <textarea rows={3} value={form.description} onChange={set('description')} /></label>
      <label>Category
        <select value={form.category} onChange={set('category')}>
          {CATEGORIES.map(c => <option key={c} value={c}>{prettyCat(c)}</option>)}
        </select>
      </label>
      <label>City<input required value={form.city} onChange={set('city')} /></label>
      <label>Website (optional)<input value={form.website} onChange={set('website')} /></label>
      <label>Contact email (shown only to matched businesses)
        <input type="email" value={form.contactEmail} onChange={set('contactEmail')} /></label>
      {error && <div className="error">{error}</div>}
      {saved && <div className="ok">Saved!</div>}
      <button>Save profile</button>
    </form>
  )
}
