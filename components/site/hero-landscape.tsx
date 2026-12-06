"use client"

import { useEffect, useRef } from "react"
import { useTheme } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

/**
 * The hero scene tells one short story on a loop: a swarm of optimisers
 * searches a loss surface, cools down, and converges on the minimum; a beam
 * marks it and a pulse runs across the contours; then the surface reshapes
 * into a new problem and the swarm starts over. A small readout shows the
 * live step and loss. three.js loads on the client only, the loop pauses
 * off-screen, and reduced motion gets one still, converged frame.
 */

type Theme = "dark" | "light"
type V3 = [number, number, number]
type Phase = "search" | "converged" | "reshape"

type Palette = {
  top: V3
  horizon: V3
  glow: V3
  fog: V3
  fogDensity: number
  terrain: V3
  line: V3
  rim: V3
  rimI: number
  key: V3
  keyI: number
  sky: V3
  ground: V3
  hemiI: number
  agent: V3
  accent: V3
  additive: boolean
}

const hex = (h: number): V3 => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]

// Values are linear; the shaders gamma-encode once at the end.
const PALETTES: Record<Theme, Palette> = {
  dark: {
    top: [0.004, 0.005, 0.008],
    horizon: [0.02, 0.03, 0.06],
    glow: [0.1, 0.3, 0.8],
    fog: [0.006, 0.008, 0.014],
    fogDensity: 0.035,
    terrain: [0.05, 0.055, 0.07],
    line: [0.42, 0.52, 0.72],
    rim: [0.55, 0.7, 1],
    rimI: 0.9,
    key: [1, 1, 1],
    keyI: 0.25,
    sky: [0.12, 0.15, 0.22],
    ground: [0.01, 0.01, 0.012],
    hemiI: 0.9,
    agent: [0.92, 0.95, 1],
    accent: [0.2, 0.57, 1],
    additive: true,
  },
  light: {
    top: [0.97, 0.975, 0.985],
    horizon: [0.86, 0.9, 0.96],
    glow: [0.2, 0.42, 0.95],
    fog: [0.975, 0.978, 0.985],
    fogDensity: 0.03,
    terrain: [0.88, 0.895, 0.92],
    line: [0.22, 0.26, 0.35],
    rim: [1, 1, 1],
    rimI: 0.35,
    key: [1, 1, 1],
    keyI: 0.55,
    sky: [1, 1, 1],
    ground: [0.55, 0.58, 0.64],
    hemiI: 0.6,
    agent: [0.08, 0.09, 0.12],
    accent: [0, 0.3, 0.95],
    additive: false,
  },
}

type Well = [number, number, number, number] // x, z (surface units), depth, width

const SURFACE = 0.55
const N_WELLS = 4

/** Height of the loss surface; reads the well arrays live. Must match the GLSL `H` below. */
function makeHeight(a: Well[], b: Well[], mixRef: { v: number }) {
  return (x: number, z: number) => {
    const m = mixRef.v
    const qx = x * SURFACE
    const qz = z * SURFACE
    let h = 0
    for (let i = 0; i < N_WELLS; i++) {
      const wx = a[i][0] + (b[i][0] - a[i][0]) * m
      const wz = a[i][1] + (b[i][1] - a[i][1]) * m
      const wd = a[i][2] + (b[i][2] - a[i][2]) * m
      const ww = a[i][3] + (b[i][3] - a[i][3]) * m
      const dx = qx - wx
      const dz = qz - wz
      h -= wd * Math.exp(-(dx * dx + dz * dz) / ww)
    }
    h += 0.14 * Math.sin(qx * 1.3) * Math.cos(qz * 1.1) + 0.06 * Math.sin(qx * 2.7 + qz * 1.9) + 0.012 * (qx * qx + qz * qz)
    h *= 1.7
    h += 0.25 * Math.sin(x * 1.7) * Math.sin(z * 1.3) + 0.12 * Math.sin(x * 4.1 + z * 3.3)
    return h
  }
}

const GLSL_H = `
uniform vec4 uA[${N_WELLS}];
uniform vec4 uB[${N_WELLS}];
uniform float uMix;
float H(vec2 p){
  vec2 q = p * ${SURFACE.toFixed(2)};
  float h = 0.0;
  for (int i = 0; i < ${N_WELLS}; i++) {
    vec4 w = mix(uA[i], uB[i], uMix);
    vec2 d = q - w.xy;
    h -= w.z * exp(-dot(d, d) / w.w);
  }
  h += 0.14 * sin(q.x * 1.3) * cos(q.y * 1.1) + 0.06 * sin(q.x * 2.7 + q.y * 1.9) + 0.012 * dot(q, q);
  h *= 1.7;
  h += 0.25 * sin(p.x * 1.7) * sin(p.y * 1.3) + 0.12 * sin(p.x * 4.1 + p.y * 3.3);
  return h;
}`

function randomWells(): Well[] {
  const wells: Well[] = []
  for (let i = 0; i < N_WELLS; i++) {
    wells.push([(Math.random() - 0.5) * 7, (Math.random() - 0.5) * 6, 0.5 + Math.random() * 0.7, 0.9 + Math.random() * 2])
  }
  // One clear winner, so convergence has somewhere to go.
  wells[Math.floor(Math.random() * N_WELLS)][2] = 1.7 + Math.random() * 0.3
  return wells
}

const N_AGENTS = 48
const TRAIL = 56
const SPREAD = 7
const LABEL: Record<Phase, string> = { search: "Searching", converged: "Converged", reshape: "New problem" }

export default function HeroLandscape({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null)
  const stepEl = useRef<HTMLSpanElement>(null)
  const lossEl = useRef<HTMLSpanElement>(null)
  const phaseEl = useRef<HTMLSpanElement>(null)
  const { resolvedTheme } = useTheme()
  const applyTheme = useRef<((t: Theme) => void) | null>(null)
  const themeRef = useRef<Theme>("dark")
  themeRef.current = resolvedTheme === "light" ? "light" : "dark"

  useEffect(() => {
    applyTheme.current?.(themeRef.current)
  }, [resolvedTheme])

  useEffect(() => {
    const el = host.current
    if (!el) return
    let disposed = false
    let cleanup = () => {}

    import("three").then((THREE) => {
      if (disposed) return
      THREE.ColorManagement.enabled = false
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
      renderer.setSize(el.clientWidth, el.clientHeight)
      renderer.domElement.style.display = "block"
      el.prepend(renderer.domElement)

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(34, el.clientWidth / el.clientHeight, 0.1, 200)
      const LOOK = new THREE.Vector3(0, -1.6, -1.2)

      // ---------- Sky ----------
      const skyU = {
        uTop: { value: new THREE.Vector3() },
        uHorizon: { value: new THREE.Vector3() },
        uGlow: { value: new THREE.Vector3() },
        uBoost: { value: 0 },
      }
      const skyGeo = new THREE.SphereGeometry(60, 32, 16)
      const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: skyU,
        vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `uniform vec3 uTop;uniform vec3 uHorizon;uniform vec3 uGlow;uniform float uBoost;varying vec3 p;
          void main(){vec3 d=normalize(p);float h=d.y;vec3 c=mix(uHorizon,uTop,smoothstep(0.,.45,h));
          float g=exp(-abs(h-.02)*14.)*smoothstep(-.6,1.,-d.z);c+=uGlow*g*(.9+uBoost);
          gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.);}`,
      })
      scene.add(new THREE.Mesh(skyGeo, skyMat))

      const world = new THREE.Group()
      scene.add(world)

      // ---------- Terrain ----------
      // Both arrays are mutated in place so `height` always reads the current surface.
      const wellsA = randomWells()
      const wellsB = wellsA.map((w) => [...w] as Well)
      const mixRef = { v: 0 }
      const height = makeHeight(wellsA, wellsB, mixRef)

      const terrainU = {
        uA: { value: wellsA.map((w) => new THREE.Vector4(...w)) },
        uB: { value: wellsB.map((w) => new THREE.Vector4(...w)) },
        uMix: { value: 0 },
        uTerrain: { value: new THREE.Vector3() },
        uLine: { value: new THREE.Vector3() },
        uRim: { value: new THREE.Vector3() },
        uRimDir: { value: new THREE.Vector3(-2, 2.2, -10).normalize() },
        uRimI: { value: 1 },
        uKey: { value: new THREE.Vector3() },
        uKeyDir: { value: new THREE.Vector3(6, 8, 6).normalize() },
        uKeyI: { value: 1 },
        uSky: { value: new THREE.Vector3() },
        uGround: { value: new THREE.Vector3() },
        uHemiI: { value: 1 },
        uFog: { value: new THREE.Vector3() },
        uFogD: { value: 0.07 },
        uAccent: { value: new THREE.Vector3() },
        uBest: { value: new THREE.Vector3(0, -99, 0) },
        uBestA: { value: 0 },
        uPulseC: { value: new THREE.Vector2() },
        uPulseR: { value: 0 },
        uPulseA: { value: 0 },
      }
      const terrainGeo = new THREE.PlaneGeometry(22, 22, 240, 240)
      terrainGeo.rotateX(-Math.PI / 2)
      const terrainMat = new THREE.ShaderMaterial({
        uniforms: terrainU,
        vertexShader: `${GLSL_H}
          varying vec3 vLocal; varying vec3 vWorld; varying vec3 vN;
          void main(){
            vec3 p = position; p.y = H(p.xz);
            float e = 0.06;
            vec3 n = normalize(vec3(H(p.xz-vec2(e,0.))-H(p.xz+vec2(e,0.)), 2.*e, H(p.xz-vec2(0.,e))-H(p.xz+vec2(0.,e))));
            vec4 w = modelMatrix * vec4(p, 1.);
            vLocal = p; vWorld = w.xyz; vN = normalize(mat3(modelMatrix) * n);
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: `
          uniform vec3 uTerrain, uLine, uRim, uRimDir, uKey, uKeyDir, uSky, uGround, uFog, uAccent, uBest;
          uniform float uRimI, uKeyI, uHemiI, uFogD, uBestA, uPulseR, uPulseA;
          uniform vec2 uPulseC;
          varying vec3 vLocal; varying vec3 vWorld; varying vec3 vN;
          void main(){
            vec3 n = normalize(vN);
            vec3 hemi = mix(uGround, uSky, n.y * .5 + .5) * uHemiI;
            vec3 col = uTerrain * (hemi + uRim * max(dot(n, uRimDir), 0.) * uRimI + uKey * max(dot(n, uKeyDir), 0.) * uKeyI);
            float dist = length(vWorld - cameraPosition);
            float fogF = 1. - exp(-pow(uFogD * dist, 2.));
            // Contours: a thin line every 1/4 unit of loss, a stronger one every 5/4.
            float k = vLocal.y * 4.;
            float minor = 1. - smoothstep(0., fwidth(k) * 1.2, abs(fract(k - .5) - .5));
            float km = vLocal.y * .8;
            float major = 1. - smoothstep(0., fwidth(km) * 1.4, abs(fract(km - .5) - .5));
            float lines = minor * .28 + major * .85;
            col = mix(col, uLine, lines * (1. - fogF));
            // The pulse that runs out from the minimum on convergence.
            float r = length(vLocal.xz - uPulseC);
            float ring = exp(-pow((r - uPulseR) * 2.2, 2.)) * uPulseA;
            col += uAccent * ring * (.35 + lines * 2.5);
            // Light pooled around the best run.
            vec3 bd = vLocal - uBest;
            col += uAccent * exp(-dot(bd, bd) * 1.4) * .55 * uBestA;
            float edge = smoothstep(6.0, 10.5, length(vLocal.xz));
            col = mix(col, uFog, max(fogF, edge));
            gl_FragColor = vec4(pow(max(col, 0.), vec3(1. / 2.2)), 1.);
          }`,
      })
      world.add(new THREE.Mesh(terrainGeo, terrainMat))

      // ---------- Swarm ----------
      type Agent = { x: number; z: number; vx: number; vz: number; y: number; trail: Float32Array; count: number }
      const agents: Agent[] = Array.from({ length: N_AGENTS }, () => ({
        x: 0,
        z: 0,
        vx: 0,
        vz: 0,
        y: 0,
        trail: new Float32Array(TRAIL * 3),
        count: 0,
      }))

      const headPos = new Float32Array(N_AGENTS * 3)
      const headCol = new Float32Array(N_AGENTS * 4)
      const headGeo = new THREE.BufferGeometry()
      headGeo.setAttribute("position", new THREE.BufferAttribute(headPos, 3))
      const headSize = new Float32Array(N_AGENTS)
      headGeo.setAttribute("aColor", new THREE.BufferAttribute(headCol, 4))
      headGeo.setAttribute("aSize", new THREE.BufferAttribute(headSize, 1))
      // Round dots with a soft glow, sized in world units so they shrink with distance.
      const headU = { uScale: { value: 1 } }
      const headMat = new THREE.ShaderMaterial({
        uniforms: headU,
        transparent: true,
        depthWrite: false,
        vertexShader: `attribute vec4 aColor; attribute float aSize; uniform float uScale; varying vec4 vColor;
          void main(){ vColor = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.);
            gl_PointSize = aSize * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec4 vColor;
          void main(){ float d = length(gl_PointCoord - .5);
            float core = 1. - smoothstep(.13, .19, d);
            float glow = exp(-d * d * 22.) * .55;
            float a = (core + glow * (1. - core)) * vColor.a;
            if (a < .01) discard;
            gl_FragColor = vec4(pow(vColor.rgb, vec3(1. / 2.2)), a); }`,
      })
      const setPointScale = () => {
        headU.uScale.value = renderer.domElement.height / (2 * Math.tan((camera.fov * Math.PI) / 360))
      }
      setPointScale()
      world.add(new THREE.Points(headGeo, headMat))

      const SEG = N_AGENTS * (TRAIL - 1)
      const trailPos = new Float32Array(SEG * 6)
      const trailCol = new Float32Array(SEG * 8)
      const trailGeo = new THREE.BufferGeometry()
      trailGeo.setAttribute("position", new THREE.BufferAttribute(trailPos, 3))
      trailGeo.setAttribute("color", new THREE.BufferAttribute(trailCol, 4))
      const trailMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
      world.add(new THREE.LineSegments(trailGeo, trailMat))

      // The best run: a halo now, a beam on convergence.
      const haloCanvas = document.createElement("canvas")
      haloCanvas.width = haloCanvas.height = 128
      const haloTex = new THREE.CanvasTexture(haloCanvas)
      const haloMat = new THREE.SpriteMaterial({ map: haloTex, depthWrite: false, transparent: true })
      const halo = new THREE.Sprite(haloMat)
      halo.scale.set(1.3, 1.3, 1)
      world.add(halo)

      const beamU = { uColor: { value: new THREE.Vector3() }, uA: { value: 0 } }
      const beamGeo = new THREE.CylinderGeometry(0.03, 0.4, 9, 32, 1, true)
      beamGeo.translate(0, 4.5, 0)
      const beamMat = new THREE.ShaderMaterial({
        uniforms: beamU,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "uniform vec3 uColor;uniform float uA;varying vec2 vUv;void main(){float a=pow(1.-vUv.y,2.2)*uA;gl_FragColor=vec4(pow(uColor,vec3(1./2.2)),a);}",
      })
      const beam = new THREE.Mesh(beamGeo, beamMat)
      beam.scale.y = 0.001
      world.add(beam)

      // ---------- Theme ----------
      let pal = PALETTES[themeRef.current]
      const paint = (t: Theme) => {
        pal = PALETTES[t]
        skyU.uTop.value.set(...pal.top)
        skyU.uHorizon.value.set(...pal.horizon)
        skyU.uGlow.value.set(...pal.glow)
        terrainU.uTerrain.value.set(...pal.terrain)
        terrainU.uLine.value.set(...pal.line)
        terrainU.uRim.value.set(...pal.rim)
        terrainU.uRimI.value = pal.rimI
        terrainU.uKey.value.set(...pal.key)
        terrainU.uKeyI.value = pal.keyI
        terrainU.uSky.value.set(...pal.sky)
        terrainU.uGround.value.set(...pal.ground)
        terrainU.uHemiI.value = pal.hemiI
        terrainU.uFog.value.set(...pal.fog)
        terrainU.uFogD.value = pal.fogDensity
        terrainU.uAccent.value.set(...pal.accent)
        beamU.uColor.value.set(...pal.accent)
        const blend = pal.additive ? THREE.AdditiveBlending : THREE.NormalBlending
        for (const m of [headMat, trailMat, haloMat, beamMat]) {
          m.blending = blend
          m.needsUpdate = true
        }
        const [r, g, b] = pal.accent.map((c) => Math.round(Math.pow(c, 1 / 2.2) * 255))
        const ctx = haloCanvas.getContext("2d")!
        ctx.clearRect(0, 0, 128, 128)
        const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
        grad.addColorStop(0, `rgba(${r},${g},${b},${pal.additive ? 0.9 : 0.45})`)
        grad.addColorStop(0.3, `rgba(${r},${g},${b},${pal.additive ? 0.35 : 0.16})`)
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, 128, 128)
        haloTex.needsUpdate = true
      }
      paint(themeRef.current)

      // ---------- Story ----------
      let phase: Phase = "search"
      let phaseT = 0
      let step = 0
      let globalMin = 0
      let best = 0
      let fade = 0
      let loss = 0

      const findMin = () => {
        let m = Infinity
        for (let i = 0; i <= 120; i++)
          for (let j = 0; j <= 120; j++) m = Math.min(m, height(-SPREAD + (2 * SPREAD * i) / 120, -SPREAD + (2 * SPREAD * j) / 120))
        return m
      }
      const spawn = () => {
        for (const a of agents) {
          a.x = (Math.random() - 0.5) * 2 * SPREAD * 0.9
          a.z = (Math.random() - 0.5) * 2 * SPREAD * 0.9
          a.vx = a.vz = 0
          a.y = height(a.x, a.z)
          a.count = 0
        }
        step = 0
        fade = 0
      }
      globalMin = findMin()
      spawn()

      const DT = 1 / 60
      const tick = () => {
        phaseT += DT
        if (phase === "search") {
          step++
          fade = Math.min(1, fade + DT * 1.5)
          const noise = 0.035 * Math.exp(-phaseT / 3.5) // annealing: the swarm cools as it learns
          let speed = 0
          best = 0
          for (let i = 0; i < N_AGENTS; i++) {
            const a = agents[i]
            const e = 1e-3
            const gx = (height(a.x + e, a.z) - height(a.x - e, a.z)) / (2 * e)
            const gz = (height(a.x, a.z + e) - height(a.x, a.z - e)) / (2 * e)
            a.vx = a.vx * 0.9 - gx * 0.011 + (Math.random() - 0.5) * noise
            a.vz = a.vz * 0.9 - gz * 0.011 + (Math.random() - 0.5) * noise
            a.x = Math.max(-SPREAD, Math.min(SPREAD, a.x + a.vx))
            a.z = Math.max(-SPREAD, Math.min(SPREAD, a.z + a.vz))
            a.y = height(a.x, a.z)
            speed += Math.hypot(a.vx, a.vz)
            if (a.y < agents[best].y) best = i
          }
          const gap = agents[best].y - globalMin
          loss = Math.max(0, gap)
          if ((phaseT > 4 && gap < 0.12 && speed / N_AGENTS < 0.006) || phaseT > 13) {
            phase = "converged"
            phaseT = 0
            terrainU.uPulseC.value.set(agents[best].x, agents[best].z)
          }
        } else if (phase === "converged") {
          for (const a of agents) {
            a.vx *= 0.85
            a.vz *= 0.85
            a.x += a.vx
            a.z += a.vz
            a.y = height(a.x, a.z)
          }
          if (phaseT > 3.6) {
            phase = "reshape"
            phaseT = 0
            const next = randomWells()
            for (let i = 0; i < N_WELLS; i++) {
              wellsA[i] = [...wellsB[i]] as Well
              wellsB[i] = next[i]
              terrainU.uA.value[i].set(...wellsA[i])
              terrainU.uB.value[i].set(...wellsB[i])
            }
            mixRef.v = 0
          }
        } else {
          const t = Math.min(1, phaseT / 2.4)
          mixRef.v = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
          fade = Math.max(0, 1 - phaseT * 2)
          if (t >= 1) {
            for (let i = 0; i < N_WELLS; i++) {
              wellsA[i] = [...wellsB[i]] as Well
              terrainU.uA.value[i].set(...wellsA[i])
            }
            mixRef.v = 0
            globalMin = findMin()
            spawn()
            phase = "search"
            phaseT = 0
          }
        }
        terrainU.uMix.value = mixRef.v

        // Convergence effects: beam, pulse, a brighter horizon.
        const c = phase === "converged" ? phaseT : -1
        const rise = c < 0 ? 0 : Math.min(1, c / 0.9)
        beam.scale.y = Math.max(0.001, 1 - Math.pow(1 - rise, 3))
        beamU.uA.value =
          c < 0 ? Math.max(0, beamU.uA.value - DT * 2) : Math.min(0.85, c * 1.5) * (c > 2.8 ? Math.max(0, 1 - (c - 2.8) / 0.8) : 1)
        terrainU.uPulseR.value = c < 0 ? 0 : c * 4.5
        terrainU.uPulseA.value = c < 0 ? 0 : Math.max(0, 1 - c / 3)
        skyU.uBoost.value = c < 0 ? skyU.uBoost.value * 0.95 : Math.max(skyU.uBoost.value, (1 - c / 3.6) * 0.8)
      }

      // ---------- Draw buffers ----------
      const sync = () => {
        let seg = 0
        for (let i = 0; i < N_AGENTS; i++) {
          const a = agents[i]
          const isBest = i === best
          a.trail.copyWithin(3, 0, (TRAIL - 1) * 3)
          a.trail[0] = a.x
          a.trail[1] = a.y + 0.04
          a.trail[2] = a.z
          a.count = Math.min(TRAIL, a.count + 1)
          const col = isBest ? pal.accent : pal.agent
          const strength = (isBest ? 1 : 0.6) * fade
          headPos[i * 3] = a.x
          headPos[i * 3 + 1] = a.y + 0.06
          headPos[i * 3 + 2] = a.z
          headCol.set([col[0], col[1], col[2], (isBest ? 1 : 0.9) * fade], i * 4)
          headSize[i] = isBest ? 0.75 : 0.42
          for (let k = 0; k < a.count - 1; k++) {
            trailPos.set(a.trail.subarray(k * 3, k * 3 + 6), seg * 6)
            const a0 = (1 - k / TRAIL) * strength
            const a1 = (1 - (k + 1) / TRAIL) * strength
            trailCol.set([col[0], col[1], col[2], a0, col[0], col[1], col[2], a1], seg * 8)
            seg++
          }
        }
        headGeo.attributes.position.needsUpdate = true
        headGeo.attributes.aColor.needsUpdate = true
        headGeo.attributes.aSize.needsUpdate = true
        trailGeo.setDrawRange(0, seg * 2)
        trailGeo.attributes.position.needsUpdate = true
        trailGeo.attributes.color.needsUpdate = true

        const b = agents[best]
        halo.position.set(b.x, b.y + 0.08, b.z)
        haloMat.opacity = fade
        const pc = terrainU.uPulseC.value
        beam.position.set(pc.x, height(pc.x, pc.y), pc.y)
        terrainU.uBest.value.set(b.x, b.y, b.z)
        terrainU.uBestA.value = fade
      }

      // ---------- Readout ----------
      let lastHud = -1e9
      const hud = (now: number, force = false) => {
        if (!force && now - lastHud < 120) return
        lastHud = now
        if (stepEl.current) stepEl.current.textContent = String(step).padStart(4, "0")
        if (lossEl.current) lossEl.current.textContent = loss.toFixed(3)
        if (phaseEl.current) {
          phaseEl.current.textContent = LABEL[phase]
          phaseEl.current.dataset.phase = phase
        }
      }

      // ---------- Camera and pointer ----------
      const target = { x: 0, y: 0 }
      const cur = { x: 0, y: 0 }
      const section = el.closest("section") ?? el
      const onPointer = (e: PointerEvent) => {
        const r = section.getBoundingClientRect()
        target.x = ((e.clientX - r.left) / r.width - 0.5) * 2
        target.y = ((e.clientY - r.top) / r.height - 0.5) * 2
      }
      section.addEventListener("pointermove", onPointer as EventListener)

      let dolly = 0
      const placeCamera = () => {
        dolly += ((phase === "converged" ? 1 : 0) - dolly) * 0.02
        camera.position.set(cur.x * 1.6, 10.5 - cur.y * 0.7 - dolly * 1.0, 15.5 - dolly * 2.2)
        camera.lookAt(LOOK)
      }

      applyTheme.current = (t) => {
        paint(t)
        if (still) renderer.render(scene, camera)
      }

      let raf = 0
      let visible = true
      let angle = 0.4
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        if (!visible) return
        tick()
        sync()
        angle += phase === "converged" ? 0.0004 : 0.0009
        world.rotation.y = angle
        cur.x += (target.x - cur.x) * 0.04
        cur.y += (target.y - cur.y) * 0.04
        placeCamera()
        renderer.render(scene, camera)
        hud(now)
      }

      world.rotation.y = angle
      if (still) {
        // Run the search offline and show the converged moment.
        for (let i = 0; i < 900 && phase === "search"; i++) {
          tick()
          if (i % 2 === 0) sync()
        }
        for (let i = 0; i < 50 && (phase as Phase) === "converged"; i++) {
          tick()
          sync()
        }
        placeCamera()
        renderer.render(scene, camera)
        hud(0, true)
      } else {
        raf = requestAnimationFrame(frame)
      }

      const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting && !document.hidden))
      io.observe(el)
      const onVis = () => (visible = !document.hidden)
      document.addEventListener("visibilitychange", onVis)
      const ro = new ResizeObserver(() => {
        const w = el.clientWidth
        const h = el.clientHeight
        if (!w || !h) return
        renderer.setSize(w, h)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        setPointScale()
        if (still) renderer.render(scene, camera)
      })
      ro.observe(el)

      requestAnimationFrame(() => el.setAttribute("data-ready", ""))

      cleanup = () => {
        cancelAnimationFrame(raf)
        io.disconnect()
        ro.disconnect()
        document.removeEventListener("visibilitychange", onVis)
        section.removeEventListener("pointermove", onPointer as EventListener)
        applyTheme.current = null
        for (const d of [skyGeo, skyMat, terrainGeo, terrainMat, headGeo, headMat, trailGeo, trailMat, beamGeo, beamMat, haloMat, haloTex]) d.dispose()
        renderer.dispose()
        renderer.domElement.remove()
      }
    })

    return () => {
      disposed = true
      cleanup()
    }
  }, [])

  return (
    <div
      ref={host}
      aria-hidden
      className={cn("opacity-0 transition-opacity duration-[1600ms] ease-out data-[ready]:opacity-100", className)}
    >
      <div className="pointer-events-none absolute bottom-4 right-5 flex gap-5 font-mono text-[12px] text-muted-foreground sm:right-8">
        <span>
          Step <span ref={stepEl} className="tabular-nums text-foreground">0000</span>
        </span>
        <span>
          Best loss <span ref={lossEl} className="tabular-nums text-foreground">0.000</span>
        </span>
        <span ref={phaseEl} className="text-foreground data-[phase=converged]:text-primary">
          Searching
        </span>
      </div>
    </div>
  )
}
