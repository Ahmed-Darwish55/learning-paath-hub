/* Terrain3D — a living contour landscape behind every page (three.js, loaded after first paint).
   Ahmed, 16 Dec: creative motion everywhere, "use GSAP and three.js".
   - Topographic lines (the platform's contour motif) drawn as a real 3D terrain that slowly flows.
   - Scrolling flies the camera over it; the faster you scroll, the higher the waves.
   - Opening a page sends a ripple through the land from the middle.
   - On desktop the land swells gently under the pointer.
   Colours follow the look and theme. Phones render at a lower resolution and 30 fps; hidden tabs stop
   rendering; "less motion" (Settings or the OS) turns it off. */
import { useEffect, useRef } from 'react'
import { reduce } from '../../lib/motion.js'

const VERT = /* glsl */`
uniform float uT, uFlow, uAmp, uPulse, uPulseT;
uniform vec2 uPtr;
attribute float aRow;
varying float vRow, vDepth, vH, vX;
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec2 mod289(vec2 x){return x-floor(x*(1./289.))*289.;}
vec3 perm(vec3 x){return mod289(((x*34.)+1.)*x);}
float snoise(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
 vec2 i=floor(v+dot(v,C.yy));vec2 x0=v-i+dot(i,C.xx);vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);
 vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=mod289(i);vec3 p=perm(perm(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
 vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);m=m*m;m=m*m;
 vec3 x=2.*fract(p*C.www)-1.;vec3 h=abs(x)-.5;vec3 ox=floor(x+.5);vec3 a0=x-ox;
 m*=1.79284291400159-.85373472095314*(a0*a0+h*h);vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;return 130.*dot(m,g);}
float land(vec2 p){ return snoise(p*.85)*.62+snoise(p*1.7+7.1)*.22+snoise(p*3.1-3.)*.05; }
void main(){
  vec3 p=position;
  vec2 q=vec2(p.x, p.z - uFlow);
  float h=land(q + vec2(uT*.015, 0.))*uAmp;
  float d=distance(p.xz, uPtr); h+=exp(-d*d*9.)*.16;
  float r=length(p.xz - vec2(0., .2)); float age=uT-uPulseT;
  h+=sin((r-age*1.1)*14.)*exp(-pow((r-age*1.1)*3.2,2.))*exp(-age*.9)*.09*uPulse;
  p.y+=h;
  vRow=aRow; vH=h; vX=p.x;
  vec4 mv=modelViewMatrix*vec4(p,1.); vDepth=-mv.z;
  gl_Position=projectionMatrix*mv;
}`
const FRAG = /* glsl */`
uniform vec3 uA, uB, uC; uniform float uAlpha;
varying float vRow, vDepth, vH, vX;
void main(){
  vec3 col=mix(mix(uA,uB,smoothstep(0.,.55,vRow)),uC,smoothstep(.55,1.,vRow));
  col+=vH*.35;
  float fog=smoothstep(4.2,1.4,vDepth)*smoothstep(.6,1.5,vDepth);
  float side=smoothstep(1.75,1.05,abs(vX));
  gl_FragColor=vec4(col, uAlpha*fog*side);
}`

const PALETTE = {
  'contour-dark': { a: '#5f8f12', b: '#c6f24d', c: '#7ff0b0', alpha: 0.42, add: true },
  'contour-light': { a: '#2f5a00', b: '#4f7a0a', c: '#1f6b4a', alpha: 0.26, add: false },
  'crystal-dark': { a: '#ff9a62', b: '#7b8cff', c: '#c6f24d', alpha: 0.34, add: true },
  'crystal-light': { a: '#e0703a', b: '#4f6cff', c: '#5f9a10', alpha: 0.22, add: false },
  'classic-dark': { a: '#4f7a0a', b: '#a9d63a', c: '#5fd1a0', alpha: 0.26, add: true },
  'classic-light': { a: '#3d6b00', b: '#5a8a12', c: '#2a7a55', alpha: 0.16, add: false }
}
const lookKey = () => {
  const h = document.documentElement
  const look = h.dataset.skin === 'crystal' ? 'crystal' : h.dataset.design === 'classic' ? 'classic' : 'contour'
  return look + '-' + (h.dataset.theme === 'light' ? 'light' : 'dark')
}

export default function Terrain3D({ route }) {
  const host = useRef(), api = useRef(null)
  useEffect(() => {
    if (reduce() || typeof WebGLRenderingContext === 'undefined') return
    let dead = false, raf = 0, cleanup = () => {}
    const start = () => import('./threeLite.js').then(THREE => {
      if (dead || !host.current) return
      const phone = innerWidth < 700
      let renderer
      try { renderer = new THREE.WebGLRenderer({ antialias: !phone, alpha: true, powerPreference: 'low-power' }) } catch { return }
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.25 : 1.5))
      renderer.setClearColor(0x000000, 0)
      host.current.appendChild(renderer.domElement)
      const scene = new THREE.Scene()
      const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 20)
      const ROWS = phone ? 38 : 56, COLS = phone ? 110 : 170
      const pos = [], row = []
      for (let r = 0; r < ROWS; r++) {
        const z = -1.6 + (r / (ROWS - 1)) * 3.2
        for (let c = 0; c < COLS - 1; c++) {
          const x0 = -1.8 + (c / (COLS - 1)) * 3.6, x1 = -1.8 + ((c + 1) / (COLS - 1)) * 3.6
          pos.push(x0, 0, z, x1, 0, z); row.push(r / (ROWS - 1), r / (ROWS - 1))
        }
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      geo.setAttribute('aRow', new THREE.Float32BufferAttribute(row, 1))
      const U = {
        uT: { value: 0 }, uFlow: { value: 0 }, uAmp: { value: 0.32 }, uPulse: { value: 0 }, uPulseT: { value: -9 },
        uPtr: { value: new THREE.Vector2(9, 9) }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uAlpha: { value: 0.4 }
      }
      const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, transparent: true, depthWrite: false })
      const lines = new THREE.LineSegments(geo, mat)
      scene.add(lines)
      let key = ''
      const paint = () => {
        const k = lookKey(); if (k === key) return; key = k
        const P = PALETTE[k]; U.uA.value.set(P.a); U.uB.value.set(P.b); U.uC.value.set(P.c); U.uAlpha.value = P.alpha
        mat.blending = P.add ? THREE.AdditiveBlending : THREE.NormalBlending; mat.needsUpdate = true
      }
      paint()
      const mo = new MutationObserver(paint); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-design', 'data-skin'] })
      const size = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < 700 ? 58 : 42; cam.updateProjectionMatrix() }
      size(); addEventListener('resize', size)
      let lastY = scrollY, vel = 0, flow = 0, ptr = new THREE.Vector2(9, 9), ptrT = new THREE.Vector2(9, 9)
      const onPtr = e => { const nx = e.clientX / innerWidth * 2 - 1, ny = e.clientY / innerHeight; ptrT.set(nx * 1.6, -1.2 + ny * 2.4) }
      if (!phone) addEventListener('pointermove', onPtr, { passive: true })
      const clock = new THREE.Clock(); let acc = 0
      const frame = () => {
        raf = requestAnimationFrame(frame)
        if (document.hidden) return
        const dt = Math.min(clock.getDelta(), 0.1); acc += dt
        if (phone && acc < 1 / 30) return
        const step = acc; acc = 0
        const y = scrollY, dy = y - lastY; lastY = y
        vel += (Math.min(Math.abs(dy) / Math.max(step, 0.016) / 2400, 1) - vel) * Math.min(step * 4, 1)
        flow += step * (0.035 + vel * 0.5)
        U.uT.value += step; U.uFlow.value = flow
        U.uAmp.value = 0.26 + vel * 0.3
        ptr.lerp(ptrT, Math.min(step * 3, 1)); U.uPtr.value.copy(ptr)
        U.uPulse.value = Math.max(0, U.uPulse.value - step * 0.25)
        const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), prog = Math.min(y / max, 1)
        cam.position.set(Math.sin(U.uT.value * 0.05) * 0.12, 0.62 + prog * 0.32, 2.15 - prog * 0.35)
        cam.lookAt(0, -0.05 - prog * 0.18, -0.4)
        renderer.render(scene, cam)
      }
      frame()
      requestAnimationFrame(() => host.current?.classList.add('on'))
      api.current = { pulse: () => { U.uPulse.value = 1; U.uPulseT.value = U.uT.value } }
      cleanup = () => {
        cancelAnimationFrame(raf); mo.disconnect(); removeEventListener('resize', size); removeEventListener('pointermove', onPtr)
        geo.dispose(); mat.dispose(); renderer.dispose(); renderer.domElement.remove(); api.current = null
      }
    }).catch(() => {})
    const idle = window.requestIdleCallback ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 600)
    return () => { dead = true; (window.cancelIdleCallback || clearTimeout)(idle); cleanup() }
  }, [])
  useEffect(() => { api.current?.pulse() }, [route])
  return <div ref={host} className="fx-terrain" aria-hidden="true" />
}
