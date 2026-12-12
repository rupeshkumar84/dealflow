import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * "Need meets Offer" hero scene (plain three.js, no extra libraries).
 *
 * Loop: amber NEEDS drift in from the left, teal OFFERS from the right.
 * A compatible pair gets a glowing line + score ring, merges into a gold DEAL orb
 * with a burst of light, and the deal flows away along a glowing river.
 * A few orbs do not match: they drift apart and fade quietly.
 *
 * This component only draws. It does not touch auth, API calls or app state.
 */

const NAVY = 0x0b1020
const RGB = { amber: [251, 191, 36], teal: [45, 212, 191], gold: [255, 213, 74] }
// Day mode uses deeper, more saturated colours so the orbs stay visible on a light background
const RGB_DAY = { amber: [245, 158, 11], teal: [13, 148, 136], gold: [234, 179, 8] }
const LINK_DIST = 4 // distance at which a compatible pair gets linked

const rand = (a, b) => a + Math.random() * (b - a)
const clamp01 = x => Math.min(1, Math.max(0, x))

/** Soft round glow (white core, coloured halo) used for every orb. */
function glowTexture([r, g, b]) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.15, `rgba(${r},${g},${b},0.95)`)
  grad.addColorStop(0.4, `rgba(${r},${g},${b},0.35)`)
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Day-mode glow: solid coloured core instead of a white one (white would vanish on a light background). */
function glowTextureDay([r, g, b]) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, `rgba(${r},${g},${b},1)`)
  grad.addColorStop(0.3, `rgba(${r},${g},${b},0.75)`)
  grad.addColorStop(0.65, `rgba(${r},${g},${b},0.2)`)
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Draws the score ring (gold circle + number) into an existing canvas. */
function drawRing(ctx, score, day) {
  ctx.clearRect(0, 0, 128, 128)
  ctx.shadowColor = day ? 'rgba(217,119,6,0.5)' : 'rgba(255,213,74,0.9)'
  ctx.shadowBlur = 14
  ctx.lineWidth = 7
  ctx.strokeStyle = day ? 'rgba(217,119,6,0.95)' : 'rgba(255,213,74,0.95)'
  ctx.beginPath()
  ctx.arc(64, 64, 48, 0, Math.PI * 2)
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.fillStyle = day ? 'rgba(255,255,255,0.95)' : 'rgba(11,16,32,0.7)'
  ctx.beginPath()
  ctx.arc(64, 64, 44, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = day ? '#92400e' : '#fff'
  ctx.font = '700 46px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(score), 64, 68)
}

export default function HeroScene() {
  const mountRef = useRef(null)
  const dealsRef = useRef(null)

  useEffect(() => {
    const mount = mountRef.current
    const dealsEl = dealsRef.current

    // Static gradient fallback (CSS) when the user prefers reduced motion or WebGL is unavailable
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
    } catch {
      return
    }

    const isMobile = window.matchMedia('(max-width: 768px)').matches || window.matchMedia('(pointer: coarse)').matches
    const MAX_ORBS = isMobile ? 7 : 12
    const TARGET = isMobile ? 6 : 9
    const DUST = isMobile ? 160 : 450
    const SLOTS = Math.floor(MAX_ORBS / 2) + 1
    const BURSTS = 4

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(NAVY, 1)
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(NAVY, 0.03)
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
    camera.position.set(0, 0, 14)

    // Shared temp vectors (no allocations inside the frame loop)
    const _v = new THREE.Vector3()
    const _v2 = new THREE.Vector3()

    let disposed = false
    // The theme is stored on <html data-theme="light|dark">. The scene follows it live.
    let isDay = document.documentElement.dataset.theme === 'light'
    let halfW = 9
    let halfH = 6.5
    // On desktop the whole scene is shifted toward the bottom band of the hero, so the
    // meeting, the score ring and the gold flow stay visible below the headline and the form card.
    let baseY = 0
    let sized = false

    // ---------- Textures ----------
    const tex = {
      amber: glowTexture(RGB.amber), teal: glowTexture(RGB.teal), gold: glowTexture(RGB.gold),
      amberD: glowTextureDay(RGB_DAY.amber), tealD: glowTextureDay(RGB_DAY.teal), goldD: glowTextureDay(RGB_DAY.gold),
    }
    const texFor = kind => {
      const k = kind === 'deal' ? 'gold' : kind === 'need' ? 'amber' : 'teal'
      return isDay ? tex[k + 'D'] : tex[k]
    }

    // ---------- Dust ----------
    const dustGeo = new THREE.BufferGeometry()
    const dustPos = new Float32Array(DUST * 3)
    for (let i = 0; i < DUST; i++) {
      dustPos[i * 3] = rand(-16, 16)
      dustPos[i * 3 + 1] = rand(-9, 9)
      dustPos[i * 3 + 2] = rand(-10, 4)
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
    const dustMat = new THREE.PointsMaterial({
      size: 0.05, color: 0x9db4ff, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
    const dust = new THREE.Points(dustGeo, dustMat)
    scene.add(dust)

    // ---------- Flow river (rebuilt when the size changes) ----------
    let curve = null
    const riverMatCore = new THREE.MeshBasicMaterial({
      color: 0xffd54a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    })
    const riverMatGlow = new THREE.MeshBasicMaterial({
      color: 0xffb300, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    })
    const riverCore = new THREE.Mesh(new THREE.BufferGeometry(), riverMatCore)
    const riverGlow = new THREE.Mesh(new THREE.BufferGeometry(), riverMatGlow)
    scene.add(riverGlow, riverCore)

    function buildRiver() {
      curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.8, -0.2, 0),
        new THREE.Vector3(1.6, 0.9, -1),
        new THREE.Vector3(halfW * 0.55, -0.7, 0.5),
        new THREE.Vector3(halfW + 2, 0.6, 0),
      ])
      riverCore.geometry.dispose()
      riverGlow.geometry.dispose()
      riverCore.geometry = new THREE.TubeGeometry(curve, 80, 0.035, 6, false)
      riverGlow.geometry = new THREE.TubeGeometry(curve, 80, 0.16, 8, false)
    }

    // ---------- Orb pool ----------
    const orbs = Array.from({ length: MAX_ORBS }, () => {
      const mat = new THREE.SpriteMaterial({
        map: tex.amber, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0,
      })
      const sprite = new THREE.Sprite(mat)
      sprite.visible = false
      sprite.renderOrder = 3
      scene.add(sprite)
      return {
        sprite, mat, active: false, kind: 'need', state: 'idle', partner: null, slot: -1,
        from: new THREE.Vector3(), to: new THREE.Vector3(), startOff: new THREE.Vector3(),
        t: 0, dur: 6, age: 0, size: 1, phase: 0, mergeT: 0, side: 1,
      }
    })

    // ---------- Link line + score ring pool ----------
    const slots = Array.from({ length: SLOTS }, () => {
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3))
      const lineMat = new THREE.LineBasicMaterial({
        color: 0xffe08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
      })
      const line = new THREE.Line(geo, lineMat)
      line.visible = false
      line.frustumCulled = false
      line.renderOrder = 2
      scene.add(line)

      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 128
      const ctx = canvas.getContext('2d')
      const ringTex = new THREE.CanvasTexture(canvas)
      ringTex.colorSpace = THREE.SRGBColorSpace
      const ringMat = new THREE.SpriteMaterial({ map: ringTex, transparent: true, depthTest: false, depthWrite: false, opacity: 0, fog: false })
      const ring = new THREE.Sprite(ringMat)
      ring.visible = false
      ring.renderOrder = 6
      scene.add(ring)
      return { active: false, age: 0, geo, lineMat, line, ctx, ringTex, ringMat, ring }
    })

    // ---------- Burst pool ----------
    const bursts = Array.from({ length: BURSTS }, () => {
      const mat = new THREE.SpriteMaterial({
        map: tex.gold, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false,
      })
      const sprite = new THREE.Sprite(mat)
      sprite.visible = false
      sprite.renderOrder = 5
      scene.add(sprite)
      return { sprite, mat, t: -1 }
    })

    // ---------- Helpers ----------
    const releaseOrb = o => {
      o.active = false
      o.state = 'idle'
      o.partner = null
      o.slot = -1
      o.sprite.visible = false
      o.mat.opacity = 0
    }
    const acquireOrb = () => {
      const o = orbs.find(x => !x.active)
      if (o) { o.active = true; o.age = 0; o.t = 0; o.sprite.visible = true }
      return o
    }
    const setKind = (o, kind) => {
      o.kind = kind
      o.mat.map = texFor(kind)
    }
    const look = (o, scaleMul, opacity) => {
      o.sprite.scale.setScalar(o.size * 2.6 * scaleMul)
      o.mat.opacity = opacity
    }
    const fireBurst = pos => {
      const b = bursts.find(x => x.t < 0)
      if (!b) return
      b.t = 0
      b.sprite.position.copy(pos)
      b.sprite.visible = true
    }
    const releaseSlot = s => {
      s.active = false
      s.line.visible = false
      s.ring.visible = false
      s.lineMat.opacity = 0
      s.ringMat.opacity = 0
    }

    // ---------- Spawning ----------
    function spawnPair() {
      const need = acquireOrb()
      const offer = acquireOrb()
      if (!need || !offer) { if (need) releaseOrb(need); if (offer) releaseOrb(offer); return false }
      const edge = halfW + 1.6
      const maxY = halfH * 0.7
      need.to.set(rand(-1.2, 0.4), rand(-0.5, 0.5), rand(-0.5, 0.5))
      offer.to.copy(need.to)
      need.from.set(-edge, rand(-maxY, maxY), rand(-1.5, 1.5))
      offer.from.set(edge, rand(-maxY, maxY), rand(-1.5, 1.5))
      setKind(need, 'need')
      setKind(offer, 'offer')
      need.partner = offer
      offer.partner = need
      for (const o of [need, offer]) {
        o.state = 'drift'
        o.dur = rand(5.6, 7)
        o.size = rand(0.9, 1.25)
        o.phase = rand(0, 6.28)
        o.slot = -1
      }
      return true
    }

    function spawnLone() {
      const o = acquireOrb()
      if (!o) return
      const side = Math.random() < 0.5 ? -1 : 1
      const edge = halfW + 1.6
      const maxY = halfH * 0.75
      o.side = side
      setKind(o, side < 0 ? 'need' : 'offer')
      o.state = 'lone'
      o.dur = rand(7, 9)
      o.size = rand(0.8, 1.1)
      o.phase = rand(0, 6.28)
      o.from.set(side * edge, rand(-maxY, maxY), rand(-2, 1))
      o.to.set(side * rand(2.2, 3.6), o.from.y * rand(0.5, 0.9), o.from.z)
    }

    function startLink(a, b) {
      a.state = 'linked'
      b.state = 'linked'
      const s = slots.find(x => !x.active)
      if (!s) return
      s.active = true
      s.age = 0
      drawRing(s.ctx, Math.round(rand(78, 98)), isDay)
      s.ringTex.needsUpdate = true
      s.line.visible = true
      s.ring.visible = true
      a.slot = b.slot = slots.indexOf(s)
    }

    // ---------- Per-frame updates ----------
    function updateOrbs(dt) {
      for (const o of orbs) {
        if (!o.active) continue
        o.age += dt

        if (o.state === 'drift' || o.state === 'linked') {
          o.t = Math.min(1, o.t + dt / o.dur)
          const p = 1 - Math.pow(1 - o.t, 2.2) // slows down as the pair approaches
          o.sprite.position.lerpVectors(o.from, o.to, p)
          o.sprite.position.y += Math.sin(o.age * 1.6 + o.phase) * 0.18 * (1 - p)
          look(o, 1, Math.min(1, o.age / 0.8))
        } else if (o.state === 'lone') {
          // Drift inward, then turn around and fade: this one has no match.
          o.t = Math.min(1, o.t + dt / o.dur)
          const t = o.t
          const p = t < 0.55 ? 1 - Math.pow(1 - t / 0.55, 2) : 1 - 0.3 * Math.pow((t - 0.55) / 0.45, 2)
          o.sprite.position.lerpVectors(o.from, o.to, p)
          o.sprite.position.y += Math.sin(o.age * 1.3 + o.phase) * 0.15
          const fadeIn = Math.min(1, t / 0.1)
          const fadeOut = t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1
          look(o, 1, fadeIn * fadeOut * 0.85)
          if (t >= 1) releaseOrb(o)
        } else if (o.state === 'flow') {
          o.t += dt / o.dur
          const p = Math.min(1, o.t)
          curve.getPoint(p, _v)
          o.sprite.position.copy(_v).addScaledVector(o.startOff, (1 - p) * (1 - p))
          look(o, 1 + Math.sin(o.age * 8) * 0.08, p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28)
          if (p >= 1) releaseOrb(o)
        }
      }

      // Pair logic: link, merge, become a gold deal
      for (const a of orbs) {
        if (!a.active || a.kind !== 'need' || !a.partner) continue
        const b = a.partner

        if (a.state === 'drift' || a.state === 'linked') {
          if (a.state === 'drift' && a.sprite.position.distanceTo(b.sprite.position) < LINK_DIST) startLink(a, b)
          if (a.slot >= 0) {
            const s = slots[a.slot]
            s.age += dt
            const pos = s.geo.attributes.position
            pos.setXYZ(0, a.sprite.position.x, a.sprite.position.y, a.sprite.position.z)
            pos.setXYZ(1, b.sprite.position.x, b.sprite.position.y, b.sprite.position.z)
            pos.needsUpdate = true
            s.lineMat.opacity = Math.min(1, s.age * 2) * 0.85
            _v.addVectors(a.sprite.position, b.sprite.position).multiplyScalar(0.5)
            s.ring.position.set(_v.x, _v.y + 0.95, _v.z + 0.4)
            s.ring.scale.setScalar(1.25 + Math.sin(s.age * 7) * 0.1)
            s.ringMat.opacity = Math.min(1, s.age * 3)
          }
          if (a.t >= 1 && b.t >= 1) {
            a.state = 'merge'
            b.state = 'merge'
            a.mergeT = 0
          }
        } else if (a.state === 'merge') {
          a.mergeT += dt / 0.4
          const m = clamp01(a.mergeT)
          look(a, 1 - 0.4 * m, 1)
          look(b, 1 - 0.4 * m, 1 - m)
          if (m >= 1) {
            // Two orbs become one gold deal orb
            if (a.slot >= 0) releaseSlot(slots[a.slot])
            fireBurst(a.sprite.position)
            curve.getPoint(0, _v2)
            a.startOff.copy(a.sprite.position).sub(_v2)
            setKind(a, 'deal')
            a.state = 'flow'
            a.t = 0
            a.dur = rand(4.2, 5.2)
            a.size = 1.5
            a.slot = -1
            a.partner = null
            releaseOrb(b)
          }
        }
      }
    }

    function updateBursts(dt) {
      for (const b of bursts) {
        if (b.t < 0) continue
        b.t += dt / 0.7
        if (b.t >= 1) { b.t = -1; b.sprite.visible = false; b.mat.opacity = 0; continue }
        b.sprite.scale.setScalar(0.6 + b.t * 6)
        b.mat.opacity = Math.pow(1 - b.t, 1.5) * (isDay ? 0.55 : 1)
      }
    }

    let spawnTimer = 0
    function updateSpawner(dt) {
      spawnTimer -= dt
      if (spawnTimer > 0) return
      let active = 0
      for (const o of orbs) if (o.active) active++
      if (active >= TARGET) return
      const free = MAX_ORBS - active
      if (free >= 2 && Math.random() < 0.72) spawnPair()
      else if (free >= 1) spawnLone()
      spawnTimer = rand(0.5, 1.2)
    }

    // ---------- Day / night palette ----------
    // Night: dark navy + additive glow. Day: light sky + normal blending with deeper colours.
    function applyPalette() {
      const bg = isDay ? 0xeef2ff : NAVY
      const blending = isDay ? THREE.NormalBlending : THREE.AdditiveBlending
      renderer.setClearColor(bg, 1)
      scene.fog.color.setHex(bg)
      scene.fog.density = isDay ? 0.02 : 0.03
      dustMat.color.setHex(isDay ? 0x6366f1 : 0x9db4ff)
      dustMat.opacity = isDay ? 0.4 : 0.55
      riverMatCore.color.setHex(isDay ? 0xd97706 : 0xffd54a)
      riverMatCore.opacity = isDay ? 0.85 : 0.55
      riverMatGlow.color.setHex(isDay ? 0xf59e0b : 0xffb300)
      riverMatGlow.opacity = isDay ? 0.22 : 0.12
      for (const m of [dustMat, riverMatCore, riverMatGlow]) { m.blending = blending; m.needsUpdate = true }
      slots.forEach(s => {
        s.lineMat.color.setHex(isDay ? 0xb45309 : 0xffe08a)
        s.lineMat.blending = blending
        s.lineMat.needsUpdate = true
      })
      bursts.forEach(bu => { bu.mat.blending = blending; bu.mat.map = isDay ? tex.goldD : tex.gold; bu.mat.needsUpdate = true })
      orbs.forEach(o => { o.mat.blending = blending; o.mat.map = texFor(o.kind); o.mat.needsUpdate = true })
    }
    const onTheme = () => {
      isDay = document.documentElement.dataset.theme === 'light'
      applyPalette()
      if (!running) renderer.render(scene, camera)
    }

    // ---------- Sizing ----------
    let resizePending = false
    function resize() {
      if (disposed) return
      const w = mount.clientWidth || 1
      const h = mount.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z
      halfW = halfH * camera.aspect
      baseY = isMobile ? 0 : halfH * 0.62
      if (!sized) { camera.position.y = baseY; sized = true }
      buildRiver()
      if (!running) renderer.render(scene, camera)
    }
    const ro = new ResizeObserver(() => {
      if (resizePending) return
      resizePending = true
      requestAnimationFrame(() => { resizePending = false; resize() })
    })

    // ---------- Mouse parallax ----------
    const pointer = { x: 0, y: 0 }
    const onMove = e => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    // ---------- Loop (pauses when hidden or off-screen) ----------
    let running = false
    let visible = true
    let raf = 0
    let last = 0
    let time = 0

    function frame(now) {
      if (!running) return
      raf = requestAnimationFrame(frame)
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      time += dt

      updateSpawner(dt)
      updateOrbs(dt)
      updateBursts(dt)

      dust.rotation.y = time * 0.012
      dust.position.x = Math.sin(time * 0.1) * 0.3

      camera.position.x += (pointer.x * 1.3 - camera.position.x) * 0.04
      camera.position.y += (baseY - pointer.y * 0.8 - camera.position.y) * 0.04
      camera.lookAt(0, baseY, 0)

      // Keep the HTML "Deals" label next to the river
      if (dealsEl && curve) {
        curve.getPoint(0.58, _v).project(camera)
        const x = (_v.x * 0.5 + 0.5) * mount.clientWidth
        const y = (-_v.y * 0.5 + 0.5) * mount.clientHeight
        dealsEl.style.transform = `translate3d(${x.toFixed(1)}px, ${(y - 34).toFixed(1)}px, 0)`
      }

      renderer.render(scene, camera)
    }
    const shouldRun = () => visible && !document.hidden
    function start() {
      if (running || !shouldRun()) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    function stop() {
      running = false
      cancelAnimationFrame(raf)
    }
    const sync = () => (shouldRun() ? start() : stop())

    const io = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync() }, { threshold: 0 })
    const onVisibility = () => sync()
    const onContextLost = e => { e.preventDefault(); stop() }
    const onContextRestored = () => sync()

    if (dealsEl) { dealsEl.style.left = '0'; dealsEl.style.top = '0'; dealsEl.style.opacity = '1' }
    renderer.domElement.addEventListener('webglcontextlost', onContextLost)
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('theme-change', onTheme)
    applyPalette()
    ro.observe(mount)
    io.observe(mount)
    resize()
    start()

    // ---------- Cleanup ----------
    return () => {
      disposed = true
      stop()
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('theme-change', onTheme)
      document.removeEventListener('visibilitychange', onVisibility)
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored)

      riverCore.geometry.dispose()
      riverGlow.geometry.dispose()
      riverMatCore.dispose()
      riverMatGlow.dispose()
      dustGeo.dispose()
      dustMat.dispose()
      orbs.forEach(o => o.mat.dispose())
      slots.forEach(s => { s.geo.dispose(); s.lineMat.dispose(); s.ringTex.dispose(); s.ringMat.dispose() })
      bursts.forEach(b => b.mat.dispose())
      Object.values(tex).forEach(t => t.dispose())
      renderer.dispose()
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div className="scene" aria-hidden="true">
      <div className="scene-mount" ref={mountRef} />
      <span className="slabel needs">Needs</span>
      <span className="slabel offers">Offers</span>
      <span className="slabel deals" ref={dealsRef}>Deals</span>
    </div>
  )
}
