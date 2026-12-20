/* «المبنى» look — the isometric engine. The 7-week path is drawn as a building that rises one floor per week:
 *  - a finished week is a solid floor; the current week is lit (lamp + your pin) and each of its courses appears as
 *    solid only once you have started it (the rest of the floor is still a blueprint, so the floor fills up as you
 *    study); later weeks are blueprints (dashed accent lines); a crane stands on the next floor, waiting for you.
 *  - stairs climb from one floor to the next.
 * Pure string SVG (no React), so the building is cheap to redraw. All colours come from CSS classes (tower.css). */

const C = Math.cos(Math.PI / 6), S = 20
export const pt = (x, y, z) => [(x - y) * C * S, (x + y) * 0.5 * S - z * S]
const pts = a => a.map(p => pt(...p).map(v => v.toFixed(1)).join(',')).join(' ')
const poly = (a, c) => `<polygon points="${pts(a)}" class="${c}"/>`
const esc = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]))

function box(x, y, z, w, d, h, k = 'o', bp) {
  const top = [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]]
  const r = [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]]
  const f = [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]]
  if (bp) return poly(r, 'i-bp') + poly(f, 'i-bp') + poly(top, 'i-bp')
  const [t, l, rr] = Array.isArray(k) ? k : ['i-' + k + 't', 'i-' + k + 'l', 'i-' + k + 'r']
  return poly(r, rr) + poly(f, l) + poly(top, t)
}
function cyl(x, y, z, r, h, bp) {
  const [cx, cy0] = pt(x, y, z), [, cy1] = pt(x, y, z + h), rx = 1.2247 * r * S, ry = 0.7071 * r * S
  if (bp) return `<path class="i-bp" d="M${cx - rx},${cy0} A${rx},${ry} 0 0 0 ${cx + rx},${cy0} V${cy1} A${rx},${ry} 0 0 0 ${cx - rx},${cy1}Z"/><ellipse class="i-bp" cx="${cx}" cy="${cy1}" rx="${rx}" ry="${ry}"/>`
  return `<path class="i-ol" d="M${cx - rx},${cy0} A${rx},${ry} 0 0 0 ${cx + rx},${cy0} V${cy1} H${cx - rx}Z"/><ellipse class="i-ot" cx="${cx}" cy="${cy1}" rx="${rx}" ry="${ry}"/>`
}
function line(a, b, c = 'i-pole') { const p = pt(...a), q = pt(...b); return `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" class="${c}"/>` }
function lamp(x, y, z) {
  const [gx, gy] = pt(x, y, z), [hx, hy] = pt(x, y, z + 2.1)
  return `<ellipse cx="${gx}" cy="${gy}" rx="46" ry="24" class="i-glow"/>` +
    line([x, y, z], [x, y, z + 1.9]) + line([x - 0.35, y, z], [x, y, z + 0.5]) + line([x + 0.35, y, z], [x, y, z + 0.5]) +
    `<path d="M${hx - 9},${hy + 6} L${hx - 6},${hy - 6} L${hx + 6},${hy - 6} L${hx + 9},${hy + 6}Z" class="i-shade"/>`
}
function pin(x, y, z, ini) {
  const [bx, by] = pt(x, y, z), top = by - 64, r = 17
  return `<g class="i-pin"><ellipse cx="${bx}" cy="${by}" rx="11" ry="5.5" class="i-pinbase"/><line x1="${bx}" y1="${by}" x2="${bx}" y2="${top + r}" class="i-pinln"/>` +
    `<circle cx="${bx}" cy="${top}" r="${r + 3}" class="i-pinring"/><circle cx="${bx}" cy="${top}" r="${r}" class="i-pinfill"/>` +
    `<text x="${bx}" y="${top + 5}" text-anchor="middle" class="i-pint">${esc(ini)}</text></g>`
}
/* a tower crane in blueprint lines: it stands on the floor you build next */
function crane(x, y, z) {
  const m = [x + 3.6, y + 0.6]
  let s = line([m[0], m[1], z], [m[0], m[1], z + 5.2], 'i-bpl') + line([m[0] + 0.4, m[1], z], [m[0] + 0.4, m[1], z + 5.2], 'i-bpl')
  for (let k = 0; k < 6; k++) s += line([m[0], m[1], z + k * 0.85], [m[0] + 0.4, m[1], z + (k + 1) * 0.85], 'i-bpl thin')
  s += line([m[0] - 5.2, m[1], z + 5.2], [m[0] + 1.6, m[1], z + 5.2], 'i-bpl') + line([m[0] + 0.2, m[1], z + 6.1], [m[0] - 4.8, m[1], z + 5.2], 'i-bpl thin') + line([m[0] + 0.2, m[1], z + 6.1], [m[0] + 1.6, m[1], z + 5.2], 'i-bpl thin')
  s += `<g class="i-hook">${line([m[0] - 3.4, m[1], z + 5.2], [m[0] - 3.4, m[1], z + 2.4], 'i-bpl thin')}${box(m[0] - 3.75, m[1] - 0.35, z + 1.7, 0.7, 0.7, 0.7, 'o', true)}</g>`
  return s
}

/* one motif per week; b(id) = true when that course's object is still a blueprint */
const M = {
  servers(x, y, z, b) {
    let s = ''
    const L = b('linux'), N = b('networks'), D = b('docker')
    s += box(x + 0.5, y + 0.5, z, 0.9, 0.8, 2.1, 'o', L) + box(x + 1.6, y + 0.5, z, 0.9, 0.8, 2.1, 'o', L)
    if (!L) for (let i = 0; i < 5; i++) { s += line([x + 0.6, y + 1.3, z + 0.35 + i * 0.35], [x + 1.25, y + 1.3, z + 0.35 + i * 0.35], 'i-led' + (i % 3 ? '' : ' g')); s += line([x + 1.7, y + 1.3, z + 0.35 + i * 0.35], [x + 2.35, y + 1.3, z + 0.35 + i * 0.35], 'i-led' + (i % 2 ? ' g' : '')) }
    s += box(x + 0.6, y + 3.1, z, 1.3, 0.9, 0.3, 'o', N) + line([x + 0.8, y + 3.3, z + 0.3], [x + 0.8, y + 3.3, z + 1], N ? 'i-bpl' : 'i-pole') + line([x + 1.7, y + 3.3, z + 0.3], [x + 1.7, y + 3.3, z + 1], N ? 'i-bpl' : 'i-pole')
    s += box(x + 2.85, y + 0.5, z, 1.2, 1.6, 0.62, ['i-ct', 'i-cl', 'i-cr'], D) + box(x + 2.85, y + 0.5, z + 0.62, 1.2, 1.6, 0.62, ['i-ct2', 'i-cl2', 'i-cr2'], D)
    return s
  },
  db(x, y, z, b) {
    const P = b('postgresql'), Q = b('qgis')
    return cyl(x + 1.3, y + 1.3, z, 0.75, 0.55, P) + cyl(x + 1.3, y + 1.3, z + 0.7, 0.75, 0.55, P) + cyl(x + 1.3, y + 1.3, z + 1.4, 0.75, 0.55, P) +
      box(x + 2.4, y + 2.2, z, 1.5, 1.5, 0.12, ['i-mt', 'i-ml', 'i-mr'], Q) + box(x + 2.4, y + 2.2, z + 0.45, 1.5, 1.5, 0.12, ['i-mt2', 'i-ml', 'i-mr'], Q) + box(x + 2.4, y + 2.2, z + 0.9, 1.5, 1.5, 0.12, ['i-mt3', 'i-ml', 'i-mr'], Q)
  },
  dash(x, y, z, b) {
    const Dh = b('dashboards'), Pg = b('postgis'), Dm = b('data-modelling')
    let s = box(x + 0.6, y + 0.6, z, 2.6, 0.18, 1.7, 'o', Dh)
    ;[0.5, 0.9, 0.7, 1.2].forEach((h, i) => { s += box(x + 0.8 + i * 0.6, y + 0.78, z + 0.25, 0.3, 0.02, h, Dh ? 'o' : ['i-bar', 'i-bar', 'i-bar'], Dh) })
    s += box(x + 0.7, y + 2.6, z, 0.8, 0.8, 0.5, 'o', Dm) + box(x + 1.8, y + 3.0, z, 0.8, 0.8, 0.5, 'o', Dm)
    return s + cyl(x + 3.2, y + 2.8, z, 0.6, 1, Pg)
  },
  globe(x, y, z, b) {
    const G = b('geoserver'), [cx, cy] = pt(x + 2, y + 2, z + 2.1)
    return box(x + 1.5, y + 1.5, z, 1, 1, 0.6, 'o', G) + `<circle cx="${cx}" cy="${cy}" r="${1.15 * S}" class="${G ? 'i-bp' : 'i-gl'}"/><ellipse cx="${cx}" cy="${cy}" rx="${1.15 * S}" ry="${0.4 * S}" class="i-bp"/><ellipse cx="${cx}" cy="${cy}" rx="${0.45 * S}" ry="${1.15 * S}" class="i-bp"/>`
  },
  desk(x, y, z, b) {
    const A = b('maps-apps-admin'), O = b('office-apps')
    return box(x + 0.7, y + 1.2, z, 2.6, 1.4, 0.9, 'o', A) + box(x + 1.3, y + 1.5, z + 0.9, 1.4, 0.12, 1.1, 'o', A) + box(x + 3.1, y + 3, z, 0.7, 0.7, 0.7, 'o', O) + box(x + 3.1, y + 3, z + 0.7, 0.7, 0.7, 0.18, 'o', O)
  },
  field(x, y, z, b) {
    const F = b('field'), P = b('print'), cls = F ? 'i-bpl' : 'i-pole'
    return line([x + 1.6, y + 1.6, z], [x + 1.9, y + 1.9, z + 1.8], cls) + line([x + 2.2, y + 1.6, z], [x + 1.9, y + 1.9, z + 1.8], cls) + line([x + 1.9, y + 2.3, z], [x + 1.9, y + 1.9, z + 1.8], cls) +
      box(x + 1.7, y + 1.7, z + 1.8, 0.45, 0.45, 0.35, 'o', F) + box(x + 2.7, y + 2.6, z, 1.2, 1, 0.8, 'o', P) + box(x + 0.5, y + 3.2, z, 0.9, 0.7, 0.5, 'o', b('handover'))
  },
  summit(x, y, z, b) {
    const T = b('practice-case')
    return box(x + 1.2, y + 1.2, z, 1.8, 1.8, 0.5, 'o', T) + box(x + 1.55, y + 1.55, z + 0.5, 1.1, 1.1, 0.5, 'o', T) + line([x + 2.1, y + 2.1, z + 1], [x + 2.1, y + 2.1, z + 3.1], T ? 'i-bpl' : 'i-pole') +
      `<path class="${T ? 'i-bp' : 'i-flag'}" d="M${pt(x + 2.1, y + 2.1, z + 3.1).join(',')} L${pt(x + 2.1, y + 3.2, z + 2.8).join(',')} L${pt(x + 2.1, y + 2.1, z + 2.4).join(',')}Z"/>`
  },
}
const MOTIFS = ['servers', 'db', 'dash', 'globe', 'desk', 'field', 'summit']
export const W = 4.4, STRIDE = 5.7, DZ = 1.5, TH = 0.42
const origin = i => ({ x: -i * STRIDE, y: 0, z: i * DZ })

/** floors: [{ n, title, state: 'done'|'current'|'next'|'locked', started: Set<courseId> }] */
function drawFloor(f, i, o, opts) {
  const bp = f.state !== 'done' && f.state !== 'current'
  const now = f.state === 'current'
  const b = id => bp || (now && !f.started.has(id))
  let g = bp ? box(o.x, o.y, o.z, W, W, TH, 's', true).replace(/class="i-bp"/g, 'class="i-bp i-slab"') : box(o.x, o.y, o.z, W, W, TH, ['i-st i-slab', 'i-sl', 'i-sr'])
  if (now) g += lamp(o.x + 0.3, o.y + 2.1, o.z + TH)
  g += (M[MOTIFS[i] || 'summit'])(o.x, o.y, o.z + TH, b)
  if (f.state === 'done') { const [fx, fy] = pt(o.x + 0.35, o.y + 0.35, o.z + TH); g += `<g class="i-ok" transform="translate(${fx.toFixed(1)} ${(fy - 10).toFixed(1)})"><circle r="9"/><path d="M-4 0l3 3 5-6"/></g>` }
  if (now && opts.me) g += pin(o.x + 3.7, o.y + 2.6, o.z + TH, opts.me)
  if (opts.crane) g += crane(o.x, o.y, o.z + TH)
  return g
}

export function building(floors, opts = {}) {
  const n = floors.length, parts = [], tags = []
  const ci = floors.findIndex(f => f.state === 'current')
  for (let i = n - 1; i >= 0; i--) {
    const f = floors[i], o = origin(i), bp = f.state !== 'done' && f.state !== 'current'
    let g = ''
    if (i < n - 1) { // stairs up to the next floor, drawn first so the floor hides their foot
      const gap = STRIDE - W, k0 = 5, nbp = floors[i + 1].state !== 'done' && floors[i + 1].state !== 'current'
      for (let k = k0 - 1; k >= 0; k--) g += box(o.x - gap + k * (gap / k0), o.y + 1.5, o.z + TH + (k0 - 1 - k) * (DZ / k0), gap / k0 + 0.02, 1.4, DZ / k0, 's', bp && nbp)
    }
    g += `<g class="i-floor ${f.state}" data-n="${f.n}">` + drawFloor(f, i, o, { me: i === ci ? opts.me : null, crane: ci >= 0 && i === ci + 1 }) + '</g>'
    parts.push(g)
    const a = pt(o.x, o.y + W, o.z + TH * 0.5); tags.push({ f, x: a[0], y: a[1] })
  }
  const xs = [], ys = []
  floors.forEach((f, i) => { const o = origin(i); [[o.x, o.y, o.z], [o.x + W, o.y, o.z], [o.x, o.y + W, o.z], [o.x + W, o.y + W, o.z], [o.x, o.y, o.z + 3.6], [o.x + 4, o.y + 0.6, o.z + 6.6]].forEach(p => { const q = pt(...p); xs.push(q[0]); ys.push(q[1]) }) })
  const pad = opts.tagRoom || 0
  const minX = Math.min(...xs) - pad - 12, maxX = Math.max(...xs) + 16, minY = Math.min(...ys) - 40, maxY = Math.max(...ys) + 24
  const vb = [minX, minY, maxX - minX, maxY - minY]
  const svg = `<svg class="tw-iso" viewBox="${vb.map(v => v.toFixed(1)).join(' ')}" role="img" aria-label="${esc(opts.label || '')}">${parts.join('')}</svg>`
  return { svg, tags: tags.reverse().map(t => ({ ...t, px: (t.x - minX) / vb[2] * 100, py: (t.y - minY) / vb[3] * 100 })) }
}

/** one floor on its own (the week page hero, the phone floor list) */
export function floor(f, i, opts = {}) {
  const g = drawFloor(f, i, { x: 0, y: 0, z: 0 }, { me: f.state === 'current' ? opts.me : null })
  const xs = [pt(0, 0, 0)[0], pt(W, 0, 0)[0], pt(0, W, 0)[0]], ys = [pt(0, 0, 3.8)[1], pt(W, W, 0)[1]]
  const pad = opts.mini ? 8 : 30
  const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad, minY = Math.min(...ys) - (opts.mini ? 6 : 34), maxY = Math.max(...ys) + (opts.mini ? 6 : 20)
  return `<svg class="tw-iso${opts.mini ? ' mini' : ''}" viewBox="${minX.toFixed(1)} ${minY.toFixed(1)} ${(maxX - minX).toFixed(1)} ${(maxY - minY).toFixed(1)}" aria-hidden="true">${g}</svg>`
}
