// Voice helpers. Uses the browser's built-in Web Speech API (no extra libraries).

export const speechSupported = () =>
  typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition)

/**
 * Starts listening. Returns a stop() function.
 * continuous=false: one sentence, then stops (commands).
 * continuous=true: keeps listening until stop() is called (dictating longer details).
 */
export function listen({ onResult, onEnd, onError, lang = 'en-IN', continuous = false }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition
  const rec = new SR()
  rec.lang = lang
  rec.continuous = continuous
  rec.interimResults = false
  rec.maxAlternatives = 1
  rec.onresult = e => {
    // Send every newly finished phrase
    for (let i = e.resultIndex || 0; i < e.results.length; i++) {
      if (e.results[i].isFinal !== false) onResult(e.results[i][0].transcript)
    }
  }
  rec.onerror = e => onError && onError(e.error)
  rec.onend = () => onEnd && onEnd()
  rec.start()
  return () => { try { rec.stop() } catch { /* already stopped */ } }
}

export function speak(text) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-IN'
  u.rate = 1
  window.speechSynthesis.speak(u)
}

export const stopSpeaking = () => 'speechSynthesis' in window && window.speechSynthesis.cancel()

// ---------- Turning a spoken sentence into a Need/Offer draft ----------

const KEYWORDS = {
  IT_SERVICES: ['website', 'web', 'app', 'developer', 'software', 'react', 'java', 'api', 'mobile', 'cloud', 'it', 'programmer', 'coding'],
  MARKETING: ['seo', 'marketing', 'ads', 'advertising', 'social media', 'branding', 'campaign', 'content', 'promotion', 'logo', 'design'],
  LOGISTICS: ['delivery', 'transport', 'logistics', 'shipping', 'courier', 'cold chain', 'last mile', 'warehouse', 'trucks'],
  MANUFACTURING: ['packaging', 'manufacturing', 'factory', 'production', 'boxes', 'machinery', 'raw material', 'eco'],
  FINANCE: ['accounting', 'gst', 'tax', 'bookkeeping', 'loan', 'finance', 'audit', 'investment'],
  LEGAL: ['lawyer', 'legal', 'contract', 'compliance', 'agreement', 'trademark', 'patent'],
  FOOD: ['food', 'catering', 'restaurant', 'meals', 'bakery', 'snacks', 'ingredients'],
  RETAIL: ['shop', 'store', 'retail', 'shelf', 'ecommerce', 'products', 'wholesale'],
  EDUCATION: ['training', 'course', 'teacher', 'tutor', 'bootcamp', 'workshop', 'education', 'classes'],
}

const CITIES = ['pune', 'mumbai', 'delhi', 'bengaluru', 'bangalore', 'chennai', 'hyderabad', 'kolkata', 'ahmedabad',
  'jaipur', 'nagpur', 'surat', 'lucknow', 'indore', 'nashik', 'thane', 'noida', 'gurgaon', 'gurugram',
  'chandigarh', 'kochi', 'bhopal', 'patna', 'vadodara', 'coimbatore']

const cap = s => s.replace(/\b\w/g, c => c.toUpperCase())

export const DRAFT_START = /^(i|we)\s+(need|want|require|offer|provide|sell|supply|can)\b|^(i am|we are|i'm)\s+(looking for|offering|providing)|^looking for\b|^(need|offering)\b/

/** "I need a web developer in Pune" -> { type, title, category, city, tags } */
export function parseListing(text) {
  const lower = text.toLowerCase().replace(/[.,!?]/g, '').trim()

  const isOffer = /\b(i|we)\s+(offer|provide|sell|supply|can\s+(offer|provide|build|supply|deliver|do))\b|\boffering\b|\bproviding\b/.test(lower)
  const type = isOffer ? 'OFFER' : 'NEED'

  // category = the one with the most keyword hits
  let category = 'OTHER', best = 0
  const tags = []
  for (const [cat, words] of Object.entries(KEYWORDS)) {
    const hits = words.filter(w => new RegExp(`\\b${w}\\b`).test(lower))
    if (hits.length > best) { best = hits.length; category = cat }
    hits.forEach(h => tags.push(h))
  }

  // city = known city, else the word after "in"
  let city = CITIES.find(c => new RegExp(`\\b${c}\\b`).test(lower)) || ''
  if (!city) {
    const m = lower.match(/\b(?:in|at|near)\s+([a-z]+)/)
    if (m && !['the', 'a', 'an', 'my', 'our'].includes(m[1])) city = m[1]
  }
  if (city === 'bangalore') city = 'bengaluru'
  if (city === 'gurgaon') city = 'gurugram'

  // title = sentence without the leading "I need" / "we offer" part
  const rest = lower
    .replace(/^(i|we)\s+(am|are)?\s*(looking for|need|want|require|offer|offering|provide|providing|sell|supply|can)\s*/, '')
    .replace(/^(looking for|need|offering)\s*/, '')
    .replace(/^(a|an|some)\s+/, '')
    .trim()
  const title = cap(`${type === 'NEED' ? 'Need' : 'Offering'} ${rest || lower}`)
    .replace(/\b(Seo|Gst|Api|Sql|Lms|Saas)\b/g, s => s.toUpperCase()).slice(0, 150)

  return { type, title, category, city: cap(city), tags: [...new Set(tags)].slice(0, 8) }
}

/** Short spoken summary of the top matches. */
export function matchesSummary(matches, max = 3) {
  if (!matches.length) return 'You have no matches yet. Post a need or an offer to get started.'
  const top = matches.slice(0, max)
  const parts = top.map((m, i) =>
    `Number ${i + 1}: ${m.business.businessName}, score ${m.score} out of 100. ${m.reasons.map(r => r.text).join('. ')}.`)
  return `You have ${matches.length} matches. ${parts.join(' ')}`
}
