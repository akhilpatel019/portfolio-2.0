import * as THREE from 'three'

const ACCENT = 0xd7f651
const INK = 0xedefe8

/**
 * Hero WebGL scene: a wireframe icosahedron core with floating satellite
 * solids and a particle field. Mouse parallax + scroll drift.
 * Pauses when offscreen, respects prefers-reduced-motion, degrades
 * gracefully when WebGL is unavailable.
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
  const isSmall = window.innerWidth < 640

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
  camera.position.set(0, 0, 9)

  const root = new THREE.Group()
  scene.add(root)

  // --- core icosahedron: dark solid + accent wireframe ---
  const icoGeo = new THREE.IcosahedronGeometry(2.35, 1)
  const inner = new THREE.Mesh(
    icoGeo,
    new THREE.MeshStandardMaterial({
      color: 0x0e1118,
      flatShading: true,
      metalness: 0.25,
      roughness: 0.5,
    })
  )
  inner.scale.setScalar(0.985)
  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(icoGeo),
    new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.6 })
  )
  const core = new THREE.Group()
  core.add(inner, wire)
  core.position.x = isSmall ? 0 : 2.2
  root.add(core)

  // --- satellites ---
  const satellites = []
  const satDefs = isSmall
    ? [
        { geo: new THREE.OctahedronGeometry(0.42), pos: [-2.2, 1.6, -1], amp: 0.5, speed: 0.7 },
        { geo: new THREE.TorusGeometry(0.5, 0.16, 12, 32), pos: [2.0, -1.8, -1.5], amp: 0.4, speed: 0.55 },
      ]
    : [
        { geo: new THREE.OctahedronGeometry(0.42), pos: [-3.4, 1.4, -1], amp: 0.55, speed: 0.7 },
        { geo: new THREE.TorusGeometry(0.5, 0.16, 12, 32), pos: [3.1, -1.9, -1.2], amp: 0.4, speed: 0.55 },
        { geo: new THREE.DodecahedronGeometry(0.38), pos: [-2.6, -2.0, -1.6], amp: 0.5, speed: 0.85 },
        { geo: new THREE.TorusKnotGeometry(0.32, 0.1, 48, 8), pos: [3.6, 2.1, -2.2], amp: 0.45, speed: 0.6 },
      ]

  for (const def of satDefs) {
    const mesh = new THREE.Mesh(
      def.geo,
      new THREE.MeshStandardMaterial({
        color: 0x0e1118,
        flatShading: true,
        metalness: 0.3,
        roughness: 0.55,
      })
    )
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(def.geo),
      new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.28 })
    )
    mesh.add(edges)
    mesh.position.set(...def.pos)
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0)
    root.add(mesh)
    satellites.push({ mesh, base: def.pos[1], amp: def.amp, speed: def.speed, off: Math.random() * Math.PI * 2 })
  }

  // --- particle field ---
  const COUNT = isSmall ? 240 : 520
  const positions = new Float32Array(COUNT * 3)
  for (let i = 0; i < COUNT; i++) {
    const r = 5.5 + Math.random() * 7
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.7
    positions[i * 3 + 2] = r * Math.cos(phi)
  }
  const particleGeo = new THREE.BufferGeometry()
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const particles = new THREE.Points(
    particleGeo,
    new THREE.PointsMaterial({
      color: ACCENT,
      size: 0.035,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    })
  )
  scene.add(particles)

  // --- lights ---
  scene.add(new THREE.AmbientLight(0xffffff, 0.5))
  const dir = new THREE.DirectionalLight(0xffffff, 2.4)
  dir.position.set(4, 6, 8)
  scene.add(dir)
  const rim = new THREE.PointLight(ACCENT, 26, 30)
  rim.position.set(-5, -3, 4)
  scene.add(rim)

  // --- sizing ---
  function resize() {
    const w = canvas.clientWidth || window.innerWidth
    const h = canvas.clientHeight || window.innerHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)

  // --- mouse parallax ---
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
  }

  // --- scroll drift ---
  let scrollP = 0
  const readScroll = () => {
    scrollP = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1)
  }
  readScroll()
  if (!reduced) window.addEventListener('scroll', readScroll, { passive: true })

  // --- visibility gating ---
  let running = true
  if ('IntersectionObserver' in window && !reduced) {
    new IntersectionObserver(
      ([entry]) => {
        running = entry.isIntersecting
      },
      { threshold: 0 }
    ).observe(canvas)
  }

  const clock = new THREE.Clock()
  const lerp = (a, b, t) => a + (b - a) * t

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05)
    const t = clock.elapsedTime

    core.rotation.y += dt * 0.22
    core.rotation.x = Math.sin(t * 0.3) * 0.12
    wire.rotation.y -= dt * 0.08

    for (const s of satellites) {
      s.mesh.position.y = s.base + Math.sin(t * s.speed + s.off) * s.amp
      s.mesh.rotation.x += dt * 0.3
      s.mesh.rotation.y += dt * 0.18
    }
    particles.rotation.y += dt * 0.02

    // mouse parallax
    smooth.x = lerp(smooth.x, mouse.x, 0.045)
    smooth.y = lerp(smooth.y, mouse.y, 0.045)
    camera.position.x = smooth.x * 0.7
    camera.position.y = -smooth.y * 0.45 - scrollP * 2.4
    camera.lookAt(0, 0, 0)

    // scroll drift on the whole group
    root.rotation.y = scrollP * 0.9
    root.rotation.x = scrollP * 0.25

    renderer.render(scene, camera)
  }

  if (reduced) {
    // single static frame
    root.rotation.y = 0.4
    renderer.render(scene, camera)
    return {
      dispose() {
        renderer.dispose()
      },
    }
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
      window.removeEventListener('resize', resize)
      renderer.dispose()
    },
  }
}
