/* GIS Lab engine: a tiny in-browser "PostGIS" over a fictional town (planar coordinates in metres).
 * It understands a practical subset of SQL:
 *   SELECT list FROM t [a] [JOIN t2 [b] ON expr | , t2 [b]] [WHERE expr] [GROUP BY exprs] [ORDER BY expr [ASC|DESC]] [LIMIT n]
 * with ST_Within / ST_Contains / ST_Intersects / ST_DWithin / ST_Distance / ST_Area / ST_Length / ST_Buffer /
 * ST_Centroid / ST_MakePoint / ST_X / ST_Y / ST_AsText, count / sum / avg / min / max, round, lower, upper,
 * comparison + AND / OR / NOT / LIKE / ILIKE / IN and arithmetic. Enough to practise real spatial questions. */

/* ------------------------------------------------------------------ data (metres, x→east, y→south as drawn) */
const P = (x, y) => ({ t: 'Point', c: [x, y] })
const PG = pts => ({ t: 'Polygon', c: pts })
const LN = pts => ({ t: 'LineString', c: pts })

export const DB = {
  districts: { geom: 'Polygon', cols: ['id', 'name', 'population', 'geom'], rows: [
    { id: 1, name: 'Zahra', population: 18500, geom: PG([[40, 40], [470, 40], [470, 330], [40, 330]]) },
    { id: 2, name: 'Nour', population: 26200, geom: PG([[470, 40], [960, 40], [960, 270], [470, 270]]) },
    { id: 3, name: 'Salam', population: 12400, geom: PG([[40, 330], [470, 330], [470, 660], [300, 660], [40, 560]]) },
    { id: 4, name: 'Wadi', population: 31800, geom: PG([[470, 270], [960, 270], [960, 660], [470, 660]]) },
  ] },
  schools: { geom: 'Point', cols: ['id', 'name', 'students', 'geom'], rows: [
    { id: 1, name: 'Al Amal', students: 420, geom: P(150, 130) },
    { id: 2, name: 'Al Fajr', students: 310, geom: P(360, 250) },
    { id: 3, name: 'Al Manar', students: 560, geom: P(600, 120) },
    { id: 4, name: 'Al Huda', students: 280, geom: P(840, 200) },
    { id: 5, name: 'Al Nahda', students: 390, geom: P(730, 90) },
    { id: 6, name: 'Al Salam', students: 240, geom: P(200, 470) },
    { id: 7, name: 'Al Rowad', students: 610, geom: P(620, 420) },
    { id: 8, name: 'Al Noor', students: 350, geom: P(860, 560) },
    { id: 9, name: 'Al Wafa', students: 300, geom: P(560, 600) },
  ] },
  hospitals: { geom: 'Point', cols: ['id', 'name', 'beds', 'geom'], rows: [
    { id: 1, name: 'Central', beds: 220, geom: P(500, 300) },
    { id: 2, name: 'North Clinic', beds: 40, geom: P(250, 90) },
    { id: 3, name: 'East Care', beds: 95, geom: P(900, 380) },
    { id: 4, name: 'South Med', beds: 130, geom: P(330, 560) },
  ] },
  roads: { geom: 'LineString', cols: ['id', 'name', 'kind', 'geom'], rows: [
    { id: 1, name: 'Ring Road', kind: 'highway', geom: LN([[40, 300], [300, 300], [500, 300], [960, 300]]) },
    { id: 2, name: 'Nile St', kind: 'main', geom: LN([[500, 40], [500, 300], [500, 660]]) },
    { id: 3, name: 'Garden St', kind: 'local', geom: LN([[100, 80], [250, 90], [400, 200]]) },
    { id: 4, name: 'Market St', kind: 'local', geom: LN([[560, 100], [730, 90], [900, 160]]) },
    { id: 5, name: 'School Rd', kind: 'local', geom: LN([[120, 420], [200, 470], [330, 560]]) },
    { id: 6, name: 'East Link', kind: 'main', geom: LN([[620, 420], [760, 470], [900, 380]]) },
  ] },
}
export const EXTENT = { w: 1000, h: 700 }

/* ------------------------------------------------------------------ geometry */
const isG = v => v && typeof v === 'object' && v.t
const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0
  return dist2(p, [a[0] + t * dx, a[1] + t * dy])
}
const segs = g => { const c = g.c, out = []; for (let i = 0; i < c.length - 1; i++) out.push([c[i], c[i + 1]]); if (g.t === 'Polygon') out.push([c[c.length - 1], c[0]]); return out }
function inPoly(p, poly) {
  let ins = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) ins = !ins
  }
  return ins
}
function segX(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b)
}
const verts = g => (g.t === 'Point' ? [g.c] : g.t === 'Circle' ? [g.c] : g.c)
const covers = (area, p) => (area.t === 'Polygon' ? inPoly(p, area.c) || segs(area).some(([a, b]) => segDist(p, a, b) < 1e-6) : area.t === 'Circle' ? dist2(p, area.c) <= area.r + 1e-9 : false)

export function distance(a, b) {
  if (!isG(a) || !isG(b)) throw new Error('ST_Distance needs two geometries')
  if (a.t === 'Circle') return Math.max(0, distance({ t: 'Point', c: a.c }, b) - a.r)
  if (b.t === 'Circle') return Math.max(0, distance(a, { t: 'Point', c: b.c }) - b.r)
  if (a.t === 'Point' && b.t === 'Point') return dist2(a.c, b.c)
  if (a.t === 'Point') return b.t === 'Polygon' && inPoly(a.c, b.c) ? 0 : Math.min(...segs(b).map(([p, q]) => segDist(a.c, p, q)))
  if (b.t === 'Point') return distance(b, a)
  if (intersects(a, b)) return 0
  return Math.min(...verts(a).map(v => distance({ t: 'Point', c: v }, b)), ...verts(b).map(v => distance({ t: 'Point', c: v }, a)))
}
export function intersects(a, b) {
  if (a.t === 'Point') return b.t === 'Point' ? dist2(a.c, b.c) < 1e-9 : b.t === 'LineString' ? distance(a, b) < 1e-6 : covers(b, a.c)
  if (b.t === 'Point') return intersects(b, a)
  if (a.t === 'Circle' || b.t === 'Circle') { const [c, o] = a.t === 'Circle' ? [a, b] : [b, a]; return distance({ t: 'Point', c: c.c }, o) <= c.r }
  if (segs(a).some(([p, q]) => segs(b).some(([r, s]) => segX(p, q, r, s)))) return true
  return (b.t === 'Polygon' && inPoly(a.c[0], b.c)) || (a.t === 'Polygon' && inPoly(b.c[0], a.c))
}
export function within(a, b) {
  if (b.t !== 'Polygon' && b.t !== 'Circle') return a.t === 'Point' && intersects(a, b)
  if (a.t === 'Circle') return b.t === 'Circle' ? dist2(a.c, b.c) + a.r <= b.r : covers(b, a.c) && Math.min(...segs(b).map(([p, q]) => segDist(a.c, p, q))) >= a.r
  return verts(a).every(v => covers(b, v))
}
export const area = g => (g.t === 'Polygon' ? Math.abs(g.c.reduce((s, p, i) => { const q = g.c[(i + 1) % g.c.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2 : g.t === 'Circle' ? Math.PI * g.r * g.r : 0)
export const length = g => (g.t === 'LineString' ? segs(g).reduce((s, [a, b]) => s + dist2(a, b), 0) : 0)
export function centroid(g) {
  if (g.t === 'Point' || g.t === 'Circle') return P(g.c[0], g.c[1])
  const n = g.c.length; return P(g.c.reduce((s, p) => s + p[0], 0) / n, g.c.reduce((s, p) => s + p[1], 0) / n)
}
export function buffer(g, r) {
  if (!(r > 0)) throw new Error('ST_Buffer: the distance must be a positive number')
  if (g.t === 'Point') return { t: 'Circle', c: g.c, r }
  if (g.t === 'Circle') return { t: 'Circle', c: g.c, r: g.r + r }
  throw new Error('ST_Buffer here works on points (schools, hospitals)')
}
export const asText = g => g.t === 'Point' ? `POINT(${g.c.join(' ')})` : g.t === 'Circle' ? `BUFFER(POINT(${g.c.join(' ')}), ${g.r})` : `${g.t.toUpperCase()}(${g.t === 'Polygon' ? '(' : ''}${g.c.map(p => p.join(' ')).join(', ')}${g.t === 'Polygon' ? '))' : ')'}`

/* ------------------------------------------------------------------ tokenizer */
const KW = new Set(['select', 'from', 'where', 'join', 'inner', 'on', 'group', 'by', 'order', 'limit', 'as', 'and', 'or', 'not', 'asc', 'desc', 'like', 'ilike', 'in', 'is', 'null', 'true', 'false', 'distinct', 'cross', 'left'])
function lex(sql) {
  const out = []; let i = 0; const s = sql
  while (i < s.length) {
    const ch = s[i]
    if (/\s/.test(ch)) { i++; continue }
    if (ch === '-' && s[i + 1] === '-') { while (i < s.length && s[i] !== '\n') i++; continue }
    if (ch === "'") { let j = i + 1, v = ''; while (j < s.length && !(s[j] === "'" && s[j + 1] !== "'")) { v += s[j] === "'" ? (j++, "'") : s[j]; j++ } if (j >= s.length) throw new Error("A text value is missing its closing quote '"); out.push({ k: 'str', v }); i = j + 1; continue }
    if (ch === '"') { const j = s.indexOf('"', i + 1); if (j < 0) throw new Error('Missing closing "'); out.push({ k: 'id', v: s.slice(i + 1, j).toLowerCase() }); i = j + 1; continue }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(s[i + 1]))) { const m = /^[0-9]*\.?[0-9]+/.exec(s.slice(i)); out.push({ k: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue }
    if (/[A-Za-z_]/.test(ch)) { const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i)); const w = m[0].toLowerCase(); out.push(KW.has(w) ? { k: 'kw', v: w } : { k: 'id', v: w }); i += m[0].length; continue }
    if (s.startsWith('::', i)) { const m = /^::\s*[A-Za-z_]+(\([^)]*\))?/.exec(s.slice(i)); i += m ? m[0].length : 2; continue } // casts are accepted and ignored
    const two = s.slice(i, i + 2)
    if (['<=', '>=', '<>', '!=', '||'].includes(two)) { out.push({ k: 'op', v: two }); i += 2; continue }
    if ('=<>+-*/(),.;'.includes(ch)) { out.push({ k: 'op', v: ch }); i++; continue }
    throw new Error(`I don't understand the character "${ch}"`)
  }
  return out
}

/* ------------------------------------------------------------------ parser → AST */
const AGG = new Set(['count', 'sum', 'avg', 'min', 'max'])
function parse(sql) {
  const t = lex(sql.trim().replace(/;\s*$/, '')); let i = 0
  const peek = (k, v) => t[i] && t[i].k === k && (v === undefined || t[i].v === v)
  const kw = v => peek('kw', v), op = v => peek('op', v)
  const eat = (k, v) => { if (!peek(k, v)) throw new Error(`Expected ${v ? v.toUpperCase() : k}${t[i] ? ` but found "${t[i].v}"` : ' at the end'}`); return t[i++] }
  const expr = () => orE()
  const orE = () => { let l = andE(); while (kw('or')) { i++; l = { n: 'bin', o: 'or', l, r: andE() } } return l }
  const andE = () => { let l = notE(); while (kw('and')) { i++; l = { n: 'bin', o: 'and', l, r: notE() } } return l }
  const notE = () => (kw('not') ? (i++, { n: 'not', e: notE() }) : cmp())
  const cmp = () => {
    let l = add()
    if (t[i]?.k === 'op' && ['=', '<', '>', '<=', '>=', '<>', '!='].includes(t[i].v)) { const o = t[i++].v; return { n: 'bin', o, l, r: add() } }
    if (kw('like') || kw('ilike')) { const o = t[i++].v; return { n: 'bin', o, l, r: add() } }
    if (kw('not') && t[i + 1]?.k === 'kw' && t[i + 1].v === 'in') { i += 2; return { n: 'not', e: { n: 'in', l, list: list() } } }
    if (kw('in')) { i++; return { n: 'in', l, list: list() } }
    if (kw('is')) { i++; const neg = kw('not') ? (i++, true) : false; eat('kw', 'null'); return { n: 'isnull', e: l, neg } }
    return l
  }
  const list = () => { eat('op', '('); const xs = [expr()]; while (op(',')) { i++; xs.push(expr()) } eat('op', ')'); return xs }
  const add = () => { let l = mul(); while (op('+') || op('-') || op('||')) { const o = t[i++].v; l = { n: 'bin', o, l, r: mul() } } return l }
  const mul = () => { let l = un(); while (op('*') || op('/')) { const o = t[i++].v; l = { n: 'bin', o, l, r: un() } } return l }
  const un = () => (op('-') ? (i++, { n: 'neg', e: un() }) : prim())
  const prim = () => {
    const x = t[i]; if (!x) throw new Error('The query ends too early')
    if (x.k === 'num') { i++; return { n: 'lit', v: x.v } }
    if (x.k === 'str') { i++; return { n: 'lit', v: x.v } }
    if (x.k === 'kw' && (x.v === 'true' || x.v === 'false')) { i++; return { n: 'lit', v: x.v === 'true' } }
    if (x.k === 'kw' && x.v === 'null') { i++; return { n: 'lit', v: null } }
    if (op('(')) { i++; const e = expr(); eat('op', ')'); return e }
    if (op('*')) { i++; return { n: 'star' } }
    if (x.k === 'id') {
      i++
      if (op('(')) { i++; const args = []; if (kw('distinct')) i++; if (!op(')')) { args.push(expr()); while (op(',')) { i++; args.push(expr()) } } eat('op', ')'); return { n: 'fn', f: x.v, args } }
      if (op('.')) { i++; if (op('*')) { i++; return { n: 'star', a: x.v } } return { n: 'col', a: x.v, c: eat('id').v } }
      return { n: 'col', c: x.v }
    }
    throw new Error(`Unexpected "${x.v}"`)
  }
  const tableRef = () => { const name = eat('id').v; let a = name; if (kw('as')) { i++; a = eat('id').v } else if (peek('id')) a = t[i++].v; return { name, a } }

  eat('kw', 'select'); if (kw('distinct')) i++
  const sel = []
  do { if (sel.length) i++; const e = expr(); let as = null; if (kw('as')) { i++; as = (peek('id') ? t[i++] : eat('str')).v } else if (peek('id')) as = t[i++].v; sel.push({ e, as }) } while (op(','))
  eat('kw', 'from')
  const from = [tableRef()]; const on = []
  for (;;) {
    if (op(',')) { i++; from.push(tableRef()); continue }
    if (kw('cross')) { i++; eat('kw', 'join'); from.push(tableRef()); continue }
    if (kw('inner') || kw('left')) i++
    if (kw('join')) { i++; from.push(tableRef()); if (kw('on')) { i++; on.push(expr()) } continue }
    break
  }
  let where = null, group = [], order = [], limit = null
  if (kw('where')) { i++; where = expr() }
  if (kw('group')) { i++; eat('kw', 'by'); group.push(expr()); while (op(',')) { i++; group.push(expr()) } }
  if (kw('order')) { i++; eat('kw', 'by'); do { if (order.length) i++; const e = expr(); let d = 1; if (kw('desc')) { i++; d = -1 } else if (kw('asc')) i++; order.push({ e, d }) } while (op(',')) }
  if (kw('limit')) { i++; limit = eat('num').v }
  if (i < t.length) throw new Error(`I stopped at "${t[i].v}". Check the order: SELECT … FROM … WHERE … GROUP BY … ORDER BY … LIMIT`)
  for (const x of on) where = where ? { n: 'bin', o: 'and', l: x, r: where } : x
  return { sel, from, where, group, order, limit }
}

/* ------------------------------------------------------------------ evaluator */
const hasAgg = e => !e || typeof e !== 'object' ? false : e.n === 'fn' && AGG.has(e.f) ? true : ['l', 'r', 'e'].some(k => hasAgg(e[k])) || (e.args || []).some(hasAgg) || (e.list || []).some(hasAgg)
const num = (v, f) => { if (typeof v !== 'number') throw new Error(`${f} needs a number`); return v }
const geo = (v, f) => { if (!isG(v)) throw new Error(`${f} needs a geometry column (geom)`); return v }
const like = (s, pat, ci) => new RegExp('^' + String(pat).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', ci ? 'i' : '').test(String(s))
const FN = {
  st_within: (a, b) => within(geo(a, 'ST_Within'), geo(b, 'ST_Within')),
  st_contains: (a, b) => within(geo(b, 'ST_Contains'), geo(a, 'ST_Contains')),
  st_intersects: (a, b) => intersects(geo(a, 'ST_Intersects'), geo(b, 'ST_Intersects')),
  st_dwithin: (a, b, d) => distance(geo(a, 'ST_DWithin'), geo(b, 'ST_DWithin')) <= num(d, 'ST_DWithin'),
  st_distance: (a, b) => distance(geo(a, 'ST_Distance'), geo(b, 'ST_Distance')),
  st_area: a => area(geo(a, 'ST_Area')), st_length: a => length(geo(a, 'ST_Length')),
  st_buffer: (a, r) => buffer(geo(a, 'ST_Buffer'), num(r, 'ST_Buffer')),
  st_centroid: a => centroid(geo(a, 'ST_Centroid')),
  st_makepoint: (x, y) => P(num(x, 'ST_MakePoint'), num(y, 'ST_MakePoint')), st_point: (x, y) => P(num(x, 'ST_Point'), num(y, 'ST_Point')),
  st_setsrid: a => a, st_transform: a => a, geography: a => a,
  st_x: a => geo(a, 'ST_X').c[0], st_y: a => geo(a, 'ST_Y').c[1], st_astext: a => asText(geo(a, 'ST_AsText')),
  st_geometrytype: a => 'ST_' + geo(a, 'ST_GeometryType').t,
  round: (x, n = 0) => { const k = 10 ** n; return Math.round(num(x, 'round') * k) / k },
  floor: x => Math.floor(x), ceil: x => Math.ceil(x), abs: x => Math.abs(x),
  lower: s => String(s).toLowerCase(), upper: s => String(s).toUpperCase(), length: s => String(s).length,
}

function ev(e, ctx) {
  switch (e.n) {
    case 'lit': return e.v
    case 'col': {
      const { row } = ctx
      if (e.a) { if (!(e.a in row)) throw new Error(`Unknown table or alias "${e.a}"`); if (!(e.c in row[e.a])) throw new Error(`Table "${e.a}" has no column "${e.c}"`); return row[e.a][e.c] }
      const hits = Object.keys(row).filter(a => e.c in row[a])
      if (!hits.length) { if (ctx.aliases && e.c in ctx.aliases) return ctx.aliases[e.c]; throw new Error(`Unknown column "${e.c}"`) }
      if (hits.length > 1) throw new Error(`Column "${e.c}" exists in more than one table. Write it as ${hits[0]}.${e.c}`)
      return row[hits[0]][e.c]
    }
    case 'neg': return -ev(e.e, ctx)
    case 'not': return !ev(e.e, ctx)
    case 'isnull': return (ev(e.e, ctx) == null) !== e.neg
    case 'in': { const v = ev(e.l, ctx); return e.list.some(x => ev(x, ctx) === v) }
    case 'bin': {
      if (e.o === 'and') return !!ev(e.l, ctx) && !!ev(e.r, ctx)
      if (e.o === 'or') return !!ev(e.l, ctx) || !!ev(e.r, ctx)
      const l = ev(e.l, ctx), r = ev(e.r, ctx)
      switch (e.o) {
        case '=': return l === r; case '<>': case '!=': return l !== r
        case '<': return l < r; case '>': return l > r; case '<=': return l <= r; case '>=': return l >= r
        case '+': return l + r; case '-': return l - r; case '*': return l * r; case '/': return l / r; case '||': return String(l) + String(r)
        case 'like': return like(l, r, false); case 'ilike': return like(l, r, true)
      }
      throw new Error('Unknown operator ' + e.o)
    }
    case 'fn': {
      if (AGG.has(e.f)) {
        if (!ctx.group) throw new Error(`${e.f}() can only be used in SELECT or ORDER BY`)
        const arg = e.args[0]
        if (e.f === 'count' && (!arg || arg.n === 'star')) return ctx.group.length
        const vals = ctx.group.map(row => ev(arg, { row })).filter(v => v != null)
        if (e.f === 'count') return vals.length
        if (!vals.length) return null
        if (e.f === 'sum') return vals.reduce((a, b) => a + b, 0)
        if (e.f === 'avg') return vals.reduce((a, b) => a + b, 0) / vals.length
        return e.f === 'min' ? vals.reduce((a, b) => (b < a ? b : a)) : vals.reduce((a, b) => (b > a ? b : a))
      }
      const f = FN[e.f]; if (!f) throw new Error(`Function ${e.f}() isn't available in this lab`)
      return f(...e.args.map(a => ev(a, ctx)))
    }
    case 'star': throw new Error('* can only be used on its own in SELECT or inside count(*)')
  }
  throw new Error('Bad expression')
}

const label = e => e.n === 'col' ? e.c : e.n === 'fn' ? e.f : '?column?'

/** Run one SELECT. → { cols, rows:[{values, src:[{table,id}], geoms:[geometry]}], ms } */
export function query(sql) {
  const t0 = performance.now()
  if (!/^\s*select\b/i.test(sql)) throw new Error(/^\s*(insert|update|delete|drop|alter|create|truncate)\b/i.test(sql) ? 'This lab is read-only: only SELECT works here.' : 'Start your query with SELECT')
  const q = parse(sql)
  for (const f of q.from) if (!DB[f.name]) throw new Error(`There is no table "${f.name}". Tables: ${Object.keys(DB).join(', ')}`)
  if (new Set(q.from.map(f => f.a)).size !== q.from.length) throw new Error('Give each table a different alias (e.g. schools s, hospitals h)')
  let rows = [{}]
  for (const f of q.from) rows = rows.flatMap(r => DB[f.name].rows.map(x => ({ ...r, [f.a]: x })))
  if (q.where) { if (hasAgg(q.where)) throw new Error('Aggregates like count() are not allowed in WHERE'); rows = rows.filter(row => !!ev(q.where, { row })) }

  const expand = () => q.sel.flatMap(s => s.e.n === 'star' ? q.from.filter(f => !s.e.a || f.a === s.e.a).flatMap(f => DB[f.name].cols.map(c => ({ e: { n: 'col', a: f.a, c }, as: c }))) : [s])
  const sel = expand()
  const grouped = q.group.length > 0 || sel.some(s => hasAgg(s.e)) || q.order.some(o => hasAgg(o.e))
  const srcOf = row => q.from.map(f => ({ table: f.name, id: row[f.a].id }))
  let out
  if (grouped) {
    const groups = new Map()
    for (const row of rows) { const k = JSON.stringify(q.group.map(g => { const v = ev(g, { row }); return isG(v) ? asText(v) : v })); (groups.get(k) || groups.set(k, []).get(k)).push(row) }
    if (!q.group.length && !groups.size) groups.set('[]', [])
    out = [...groups.values()].map(g => {
      const ctx = { row: g[0] || Object.fromEntries(q.from.map(f => [f.a, {}])), group: g }
      const values = sel.map(s => ev(s.e, ctx))
      return { values, ctx: { ...ctx, aliases: Object.fromEntries(sel.map((s, i) => [s.as || label(s.e), values[i]])) }, src: g.flatMap(srcOf) }
    })
  } else {
    out = rows.map(row => { const ctx = { row }; const values = sel.map(s => ev(s.e, ctx)); return { values, ctx: { ...ctx, aliases: Object.fromEntries(sel.map((s, i) => [s.as || label(s.e), values[i]])) }, src: srcOf(row) } })
  }
  for (const o of [...q.order].reverse()) {
    const key = r => (o.e.n === 'lit' && Number.isInteger(o.e.v) ? r.values[o.e.v - 1] : ev(o.e, r.ctx))
    out = out.map((r, i) => ({ r, i, k: key(r) })).sort((a, b) => (a.k < b.k ? -o.d : a.k > b.k ? o.d : a.i - b.i)).map(x => x.r)
  }
  if (q.limit != null) out = out.slice(0, q.limit)
  const seen = new Set()
  const result = out.map(r => ({ values: r.values, src: r.src.filter(s => { const k = r.values.length + s.table + s.id; return true || k }), geoms: r.values.filter(isG) }))
  void seen
  return { cols: sel.map(s => s.as || label(s.e)), rows: result, ms: Math.max(1, Math.round(performance.now() - t0)), tables: q.from.map(f => f.name) }
}

/* ------------------------------------------------------------------ task checks
 * A task passes when the learner's result "covers" the reference answer: same number of rows, and every reference
 * row can be matched to a different result row that contains all of its values (numbers within 1%). So extra
 * columns, column order and aliases never matter; only the data does. */
const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= Math.max(0.5, Math.abs(b) * 0.01) : isG(a) && isG(b) ? asText(a) === asText(b) : a === b
export function checkTask(task, res) {
  if (!res || !res.rows) return false
  let ref; try { ref = query(task.answer) } catch { return false }
  if (ref.rows.length !== res.rows.length) return false
  const used = new Set()
  const fits = (want, got) => want.every(v => got.some(g => same(g, v)))
  for (const [i, w] of ref.rows.entries()) {
    const order = task.ordered ? [i] : res.rows.map((_, j) => j)
    const j = order.find(j => !used.has(j) && fits(w.values, res.rows[j].values))
    if (j === undefined) return false
    used.add(j)
  }
  return true
}

export const fmt = v => v == null ? 'NULL' : isG(v) ? asText(v) : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100)) : typeof v === 'boolean' ? (v ? 'true' : 'false') : String(v)
export const isGeom = isG
