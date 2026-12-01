import * as THREE from 'three'

const ACCENT = 0xd7f651
const INK = 0xedefe8
const BG = 0x08090d

/** Soft round particle sprite (canvas-generated radial glow). */
function softDotTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.3, 'rgba(255,255,255,0.6)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

/**
 * Hero WebGL scene v2:
 * - dark icosahedron core with inner glow + double wireframe shells
 * - two thin orbit rings, satellite solids, soft particle field
 * - fog for depth, mouse parallax, scroll "camera dive" driven by
 *   the hero ScrollTrigger (window 'hero:progress' events)
 * - click/tap pulse, responsive layout per aspect + height,
 *   pauses offscreen, reduced-motion static frame, WebGL fallback
 */
export function initScene(canvas) {
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
  } catch {
    canvas.style.display = 'none'
    return { dispose() {} }
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const isSmall = window.innerWidth < 700

  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(BG, 0.05)

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120)
  camera.position.set(0, 0, 10)

  const root = new THREE.Group()
  scene.add(root)

  /* ---------- core ---------- */
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 32, 32),
    new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.14 })
  )
  const icoGeo = new THREE.IcosahedronGeometry(2.2, 1)
  const inner = new THREE.Mesh(
    icoGeo,
    new THREE.MeshStandardMaterial({
      color: 0x0e1118,
      flatShading: true,
      metalness: 0.3,
      roughness: 0.45,
    })
  )
  inner.scale.setScalar(0.985)
  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(icoGeo),
    new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.55 })
  )
  const shell = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.85, 1)),
    new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.1 })
  )
  const core = new THREE.Group()
  core.add(glow, inner, wire, shell)
  root.add(core)

  /* ---------- orbit rings ---------- */
  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(3.05, 0.012, 8, 110),
    new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.32 })
  )
  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(3.65, 0.008, 8, 110),
    new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.14 })
  )
  ringA.rotation.set(Math.PI / 2.12, 0.25, 0)
  ringB.rotation.set(Math.PI / 2.5, -0.4, 0.3)
  root.add(ringA, ringB)

  /* ---------- satellites ---------- */
  const satDefs = isSmall
    ? [
        { geo: new THREE.OctahedronGeometry(0.4), pos: [-2.1, 1.5, -1], amp: 0.5, speed: 0.7 },
        { geo: new THREE.TorusGeometry(0.48, 0.15, 12, 32), pos: [1.9, -1.7, -1.5], amp: 0.4, speed: 0.55 },
      ]
    : [
        { geo: new THREE.OctahedronGeometry(0.42), pos: [-3.5, 1.5, -1], amp: 0.55, speed: 0.7 },
        { geo: new THREE.TorusGeometry(0.5, 0.16, 12, 32), pos: [3.2, -1.9, -1.2], amp: 0.4, speed: 0.55 },
        { geo: new THREE.DodecahedronGeometry(0.36), pos: [-2.7, -2.1, -1.6], amp: 0.5, speed: 0.85 },
        { geo: new THREE.TorusKnotGeometry(0.3, 0.09, 48, 8), pos: [3.7, 2.2, -2.2], amp: 0.45, speed: 0.6 },
      ]

  const satellites = satDefs.map((def) => {
    const mesh = new THREE.Mesh(
      def.geo,
      new THREE.MeshStandardMaterial({
        color: 0x0e1118,
        flatShading: true,
        metalness: 0.35,
        roughness: 0.5,
      })
    )
    mesh.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(def.geo),
        new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.3 })
      )
    )
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0)
    root.add(mesh)
    return { mesh, def, off: Math.random() * Math.PI * 2 }
  })

  /* ---------- particles (soft round sprites) ---------- */
  const COUNT = isSmall ? 220 : 450
  const positions = new Float32Array(COUNT * 3)
  for (let i = 0; i < COUNT; i++) {
    const r = 6 + Math.random() * 8
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.75
    positions[i * 3 + 2] = r * Math.cos(phi)
  }
  const pGeo = new THREE.BufferGeometry()
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      color: ACCENT,
      map: softDotTexture(),
      size: 0.16,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    })
  )
  scene.add(particles)

  /* ---------- lights ---------- */
  scene.add(new THREE.AmbientLight(0xffffff, 0.4))
  const dir = new THREE.DirectionalLight(0xffffff, 2.2)
  dir.position.set(4, 6, 8)
  scene.add(dir)
  const rim = new THREE.PointLight(ACCENT, 30, 40)
  rim.position.set(-6, -3, 5)
  scene.add(rim)
  const fill = new THREE.PointLight(0x8fb3ff, 8, 40)
  fill.position.set(6, 4, -4)
  scene.add(fill)

  /* ---------- responsive layout ---------- */
  let baseScale = 1
  function layout() {
    const w = canvas.clientWidth || window.innerWidth
    const h = canvas.clientHeight || window.innerHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()

    const aspect = w / h
    const narrow = aspect < 0.95
    let scale = 1
    if (narrow) {
      core.position.set(0, 1.15, -1.6)
      scale = 0.78
    } else {
      core.position.set(2.35, 0.15, 0)
      if (h < 760) scale = 0.88
    }
    baseScale = scale
    core.scale.setScalar(scale)
    const spread = narrow ? 0.72 : 1
    for (const s of satellites) {
      s.mesh.position.set(s.def.pos[0] * spread, s.def.pos[1] * spread, s.def.pos[2])
      s.baseY = s.def.pos[1] * spread
    }
  }
  layout()
  window.addEventListener('resize', layout)

  /* ---------- input ---------- */
  const mouse = { x: 0, y: 0 }
  const smooth = { x: 0, y: 0 }
  if (!reduced) {
    window.addEventListener(
      'pointermove',
      (e) => {
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1
        mouse.y = (e.clientY / window.innerHeight) * 2 - 1
      },
      { passive: true }
    )
    // click / tap pulse
    let pulseT = Infinity
    window.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.hero')) pulseT = 0
    }, { passive: true })

    // scroll dive — driven by hero ScrollTrigger events, scroll fallback
    let gotEvent = false
    let scrollP = 0
    window.addEventListener('hero:progress', (e) => {
      gotEvent = true
      scrollP = e.detail || 0
    })
    const fallbackScroll = () => {
      if (gotEvent) return
      scrollP = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1)
    }
    fallbackScroll()
    window.addEventListener('scroll', fallbackScroll, { passive: true })

    /* ---------- visibility gating ---------- */
    let running = true
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(
        ([entry]) => { running = entry.isIntersecting },
        { threshold: 0 }
      ).observe(canvas)
    }

    const clock = new THREE.Clock()
    const lerp = (a, b, t) => a + (b - a) * t

    function frame() {
      const dt = Math.min(clock.getDelta(), 0.05)
      const t = clock.elapsedTime

      core.rotation.y += dt * 0.2
      core.rotation.x = Math.sin(t * 0.28) * 0.1
      wire.rotation.y -= dt * 0.07
      shell.rotation.y += dt * 0.04
      ringA.rotation.z += dt * 0.14
      ringB.rotation.z -= dt * 0.09

      // breathing glow
      glow.material.opacity = 0.12 + Math.sin(t * 1.4) * 0.035

      // click pulse spring
      if (pulseT < 0.8) {
        const s = 1 + Math.sin(pulseT * 14) * 0.05 * Math.exp(-pulseT * 7)
        core.scale.setScalar(baseScale * s)
        pulseT += dt
      }

      for (const s of satellites) {
        s.mesh.position.y = s.baseY + Math.sin(t * s.def.speed + s.off) * s.def.amp
        s.mesh.rotation.x += dt * 0.3
        s.mesh.rotation.y += dt * 0.18
      }
      particles.rotation.y += dt * 0.018

      // mouse parallax
      smooth.x = lerp(smooth.x, mouse.x, 0.05)
      smooth.y = lerp(smooth.y, mouse.y, 0.05)
      camera.position.x = smooth.x * 0.75
      camera.position.y = -smooth.y * 0.5 - scrollP * 2.6
      camera.lookAt(0, 0, 0)

      // scroll drift
      root.rotation.y = scrollP * 1.05
      root.rotation.x = scrollP * 0.22

      renderer.render(scene, camera)
    }

    let rafId
    function loop() {
      if (running) frame()
      rafId = requestAnimationFrame(loop)
    }
    loop()

    return {
      dispose() {
        cancelAnimationFrame(rafId)
        window.removeEventListener('resize', layout)
        renderer.dispose()
      },
    }
  }

  // reduced motion: one static, nicely-posed frame
  root.rotation.y = 0.35
  renderer.render(scene, camera)
  return {
    dispose() {
      renderer.dispose()
    },
  }
}
