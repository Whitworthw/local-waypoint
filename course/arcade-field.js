// Moving parts of Comet Coder: the ship, comets, shots and sparks. Sizes are CSS pixels.
// step() returns what happened, so the rules stay in arcade-engine.js.
const tau = Math.PI * 2
export function wrap(text, width, measure) {
  const lines = []
  let line = ''
  for (const word of text.split(/(?<= )/)) {
    if (line && measure(line + word.trimEnd()) > width) {
      lines.push(line.trimEnd())
      line = word
    } else line += word
    // One long word: cut it where it must break.
    while (measure(line.trimEnd()) > width && line.length > 4) {
      let cut = line.length - 1
      while (cut > 3 && measure(line.slice(0, cut)) > width) cut--
      lines.push(line.slice(0, cut))
      line = line.slice(cut)
    }
  }
  if (line.trim()) lines.push(line.trimEnd())
  return lines
}
export function createField(random = Math.random) {
  return {
    w: 360,
    h: 400,
    ship: { x: 180, aim: 180, tilt: 0, kick: 0 },
    comets: [],
    shots: [],
    sparks: [],
    stars: Array.from({ length: 70 }, () => ({ x: random(), y: random(), z: 0.25 + random() * 0.75 })),
    target: null,
    keys: 0,
    shake: 0,
    mode: 'idle',
    random,
    time: 0,
  }
}
export function resize(f, w, h) {
  const kx = w / f.w,
    ky = h / f.h
  f.ship.x *= kx
  f.ship.aim *= kx
  for (const c of f.comets) {
    c.x *= kx
    c.y *= ky
    c.home = c.home && { x: c.home.x * kx, y: c.home.y * ky }
  }
  f.w = w
  f.h = h
}
const shipY = (f) => f.h - 44
const boxed = (text, i, x, y, max, measure) => {
  const lines = wrap(text, max - 26, measure)
  return {
    i,
    text,
    lines,
    x,
    y,
    w: Math.min(max, Math.max(56, ...lines.map((l) => measure(l) + 28))),
    h: 20 + lines.length * 20,
    hit: 0,
    spin: 0,
  }
}
// One comet for each answer, side by side and at different heights.
export function launch(f, options, seconds, measure) {
  const lane = f.w / options.length
  f.mode = 'fall'
  f.shots = []
  f.target = null
  f.comets = options.map((text, i) => {
    const c = boxed(text, i, lane * (i + 0.5), 0, Math.min(230, lane - 8), measure)
    c.y = c.h / 2 + 8 + [0, 34, 14, 46][(i + options.length) % 4]
    c.wob = f.random() * tau
    return c
  })
  f.speed = (shipY(f) - 30) / seconds
}
// Code pieces float in rows and wait to be shot in order.
export function scatter(f, tokens, measure) {
  f.mode = 'float'
  f.shots = []
  f.target = null
  const perRow = f.w < 520 ? 2 : f.w < 760 ? 3 : 4
  const rows = Math.ceil(tokens.length / perRow)
  const space = Math.min(86, (shipY(f) - 60) / rows)
  f.comets = tokens.map(({ id, text }, n) => {
    const row = Math.floor(n / perRow)
    const inRow = Math.min(perRow, tokens.length - row * perRow)
    const lane = f.w / inRow
    const home = { x: lane * ((n % perRow) + 0.5), y: 38 + space * (row + 0.35) }
    const c = boxed(text, id, home.x, -40 - row * 30, Math.min(240, lane - 10), measure)
    return { ...c, home, wob: n * 1.3 }
  })
}
export const cometAt = (f, x, y) =>
  [...f.comets]
    .reverse()
    .find((c) => !c.gone && Math.abs(c.x - x) < c.w / 2 + 12 && Math.abs(c.y - y) < c.h / 2 + 12)
export function aimAt(f, id) {
  const c = f.comets.find((v) => v.i === id && !v.gone)
  if (c && (f.mode === 'fall' || f.mode === 'float')) f.target = id
}
export function steer(f, x) {
  f.target = null
  f.ship.aim = Math.max(20, Math.min(f.w - 20, x))
}
export function fire(f) {
  if (f.shots.length > 2 || !['fall', 'float'].includes(f.mode)) return false
  f.shots.push({ x: f.ship.x, y: shipY(f) - 20, aim: f.target })
  f.ship.kick = 1
  return true
}
export function burst(f, x, y, color, n = 16, still = false) {
  if (still) return
  for (let i = 0; i < n && f.sparks.length < 180; i++) {
    const a = f.random() * tau,
      v = 40 + f.random() * 190
    f.sparks.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 1,
      size: 2 + f.random() * 3,
      color,
    })
  }
}
export const freeze = (f) => {
  f.mode = 'still'
  f.shots = []
  f.target = null
}
export function step(f, dt) {
  const events = []
  f.time += dt
  const { ship } = f
  if (f.keys && f.target === null) ship.aim = Math.max(20, Math.min(f.w - 20, ship.aim + f.keys * 420 * dt))
  const goal = f.target === null ? null : f.comets.find((c) => c.i === f.target && !c.gone)
  if (goal) ship.aim = Math.max(20, Math.min(f.w - 20, goal.x))
  const before = ship.x
  ship.x += (ship.aim - ship.x) * (1 - Math.exp(-dt * 14))
  ship.tilt += ((ship.x - before) / Math.max(dt, 0.001) / 1400 - ship.tilt) * Math.min(1, dt * 12)
  ship.kick = Math.max(0, ship.kick - dt * 6)
  f.shake = Math.max(0, f.shake - dt * 3)
  if (goal && Math.abs(ship.x - goal.x) < Math.max(8, goal.w * 0.2) && !f.shots.length && fire(f))
    events.push({ type: 'shot' })
  for (const c of f.comets) {
    c.hit = Math.max(0, c.hit - dt * 3)
    if (c.gone) continue
    if (f.mode === 'fall') {
      c.y += f.speed * dt
      if (c.y > shipY(f) - 34 && !f.escaped) {
        events.push({ type: 'escaped' })
        f.mode = 'still'
        break
      }
    } else if (c.home) {
      const k = 1 - Math.exp(-dt * 6)
      c.x += (c.home.x + Math.sin(f.time * 0.9 + c.wob) * 4 - c.x) * k
      c.y += (c.home.y + Math.cos(f.time * 1.1 + c.wob) * 5 - c.y) * k
    }
  }
  for (const s of f.shots) {
    const from = s.y
    s.y -= 1050 * dt
    // Check the whole way of this frame, so a fast shot can never pass through a comet.
    const struck = f.comets
      .filter(
        (c) =>
          !c.gone &&
          Math.abs(c.x - s.x) < c.w / 2 &&
          c.y + c.h / 2 >= s.y &&
          c.y - c.h / 2 <= from &&
          (s.aim === null || s.aim === c.i),
      )
      .sort((a, b) => b.y - a.y)[0]
    if (struck) {
      s.dead = true
      f.target = null
      events.push({ type: 'hit', i: struck.i, x: struck.x, y: struck.y })
      break
    }
  }
  f.shots = f.shots.filter((s) => !s.dead && s.y > -20)
  for (const p of f.sparks) {
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vx *= 1 - dt * 1.6
    p.vy *= 1 - dt * 1.6
    p.life -= dt * 1.5
  }
  f.sparks = f.sparks.filter((p) => p.life > 0)
  return events
}
export function draw(f, ctx, look) {
  const { color, still, theme, font, mark, right } = look
  ctx.clearRect(0, 0, f.w, f.h)
  ctx.save()
  if (f.shake && !still)
    ctx.translate(Math.sin(f.time * 70) * f.shake * 5, Math.cos(f.time * 57) * f.shake * 3)
  for (const s of f.stars) {
    const y = still ? s.y : (s.y + f.time * 0.028 * s.z) % 1
    ctx.globalAlpha = 0.18 + s.z * 0.45
    ctx.fillStyle = theme.star
    ctx.fillRect(s.x * f.w, y * f.h, s.z * 2, s.z * 2)
  }
  ctx.globalAlpha = 1
  ctx.font = font
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const c of f.comets) {
    if (c.gone) continue
    const x = c.x - c.w / 2,
      y = c.y - c.h / 2
    const good = c.i === right,
      hint = c.i === mark
    if (f.mode === 'fall' && !still) {
      const g = ctx.createLinearGradient(0, y - 46, 0, y + 6)
      g.addColorStop(0, color + '00')
      g.addColorStop(1, color + '66')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(x + 14, y + 6)
      ctx.lineTo(c.x + Math.sin(f.time * 3 + c.wob) * 5, y - 46)
      ctx.lineTo(x + c.w - 14, y + 6)
      ctx.fill()
    }
    ctx.fillStyle = good ? theme.good : theme.panel
    ctx.strokeStyle = good ? theme.goodLine : f.target === c.i || hint ? theme.text : color
    ctx.lineWidth = f.target === c.i || hint || good ? 3 : 1.7
    ctx.beginPath()
    ctx.roundRect(x + (still ? 0 : Math.sin(f.time * 60) * c.hit * 5), y, c.w, c.h, 13)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = theme.text
    c.lines.forEach((line, n) => ctx.fillText(line, c.x, c.y + (n - (c.lines.length - 1) / 2) * 20))
  }
  ctx.fillStyle = color
  for (const s of f.shots) {
    ctx.beginPath()
    ctx.roundRect(s.x - 2.5, s.y, 5, 22, 3)
    ctx.fill()
  }
  for (const p of f.sparks) {
    ctx.globalAlpha = p.life
    ctx.fillStyle = p.color
    ctx.fillRect(p.x, p.y, p.size, p.size)
  }
  ctx.globalAlpha = 1
  const { ship } = f
  ctx.translate(ship.x, shipY(f) + ship.kick * 5)
  ctx.rotate(Math.max(-0.35, Math.min(0.35, ship.tilt)))
  if (!still) {
    ctx.fillStyle = theme.flame
    ctx.beginPath()
    ctx.moveTo(-6, 15)
    ctx.lineTo(0, 27 + Math.sin(f.time * 40) * 5)
    ctx.lineTo(6, 15)
    ctx.fill()
  }
  // The ship is a pair of code brackets with a cockpit between them.
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.strokeStyle = theme.text
  ctx.lineWidth = 4.5
  ctx.beginPath()
  ctx.moveTo(-9, -13)
  ctx.lineTo(-21, 6)
  ctx.lineTo(-9, 15)
  ctx.moveTo(9, -13)
  ctx.lineTo(21, 6)
  ctx.lineTo(9, 15)
  ctx.stroke()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, -24)
  ctx.quadraticCurveTo(9, -4, 6, 14)
  ctx.lineTo(-6, 14)
  ctx.quadraticCurveTo(-9, -4, 0, -24)
  ctx.fill()
  ctx.restore()
}
