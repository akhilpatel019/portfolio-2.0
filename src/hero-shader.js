import * as THREE from 'three'

/**
 * Hand-written GLSL hero background.
 * Domain-warped fbm "smoke" in deep space with olive/lime highlights,
 * a warp bulge + glow that follows the cursor, scroll dimming,
 * vignette and grain baked into the shader.
 *
 * Rendered at 0.6x resolution and upscaled — soft noise tolerates it,
 * fill-rate drops ~3x. Pauses offscreen; static frame for reduced motion.
 */

const VERT = /* glsl */ `
  void main() {
    gl_Position = vec4(position, 1.0);
  }
`

const FRAG = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2  uRes;
  uniform vec2  uMouse;   // pixels, y-up (matches gl_FragCoord)
  uniform float uScroll;  // 0..1 hero scroll progress

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
      v += amp * noise(p);
      p = p * 2.03 + vec2(17.3, 9.1);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
    float t = uTime * 0.08;

    // cursor: distance in uv space
    vec2 m = (uMouse - 0.5 * uRes) / uRes.y;
    float md = length(uv - m);

    // warp bulge around the cursor
    vec2 wuv = uv;
    wuv += 0.22 * exp(-md * md * 7.0) *
      vec2(sin(uv.y * 5.0 + t * 4.0), cos(uv.x * 5.0 - t * 3.0));

    // domain-warped fbm
    vec2 q = vec2(
      fbm(wuv * 1.55 + t),
      fbm(wuv * 1.55 - t * 0.7 + 5.2)
    );
    vec2 r = vec2(
      fbm(wuv * 1.55 + q * 1.8 + vec2(1.7, 9.2)),
      fbm(wuv * 1.55 + q * 1.8 + vec2(8.3, 2.8))
    );
    float f = fbm(wuv * 1.35 + r * 1.6);

    // palette: deep space -> olive -> lime highlights
    vec3 base  = vec3(0.026, 0.030, 0.042);
    vec3 olive = vec3(0.14, 0.18, 0.08);
    vec3 lime  = vec3(0.62, 0.80, 0.24);

    vec3 col = base;
    col = mix(col, olive, smoothstep(0.28, 0.78, f));
    col = mix(col, lime * 0.5, smoothstep(0.52, 0.95, length(q) * 0.62) * 0.55);
    col += lime * pow(clamp(r.x - 0.58, 0.0, 1.0), 2.0) * 0.75;

    // cursor glow + faint ring
    col += lime * exp(-md * md * 20.0) * 0.10;
    col += lime * exp(-abs(md - 0.16) * 40.0) * 0.05;

    // vignette
    float vig = smoothstep(1.3, 0.35, length(uv));
    col *= mix(0.5, 1.0, vig);

    // baked grain
    col += (hash(gl_FragCoord.xy + fract(uTime) * 7.0) - 0.5) * 0.035;

    // dim as the hero scrolls away
    col *= 1.0 - uScroll * 0.85;

    gl_FragColor = vec4(col, 1.0);
  }
`

export function initHeroShader(canvas) {
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    })
  } catch {
    canvas.style.display = 'none'
    return { dispose() {} }
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

  const uniforms = {
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uScroll: { value: 0 },
  }

  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms })
  )
  scene.add(quad)

  // mouse in canvas pixels, y flipped to match gl_FragCoord
  const mouse = { x: 0, y: 0 }
  const smooth = { x: 0, y: 0 }
  let hasMouse = false
  const RES_SCALE = 0.6

  function size() {
    const w = canvas.clientWidth || window.innerWidth
    const h = canvas.clientHeight || window.innerHeight
    const rw = Math.max(1, Math.round(w * RES_SCALE))
    const rh = Math.max(1, Math.round(h * RES_SCALE))
    renderer.setSize(rw, rh, false)
    uniforms.uRes.value.set(rw, rh)
    if (!hasMouse) {
      mouse.x = rw * 0.72
      mouse.y = rh * 0.62
    }
  }
  size()
  window.addEventListener('resize', size)

  const onMove = (e) => {
    hasMouse = true
    const rect = canvas.getBoundingClientRect()
    const sx = rect.width ? renderer.domElement.width / rect.width : RES_SCALE
    mouse.x = (e.clientX - rect.left) * sx
    mouse.y = renderer.domElement.height - (e.clientY - rect.top) * sx
  }
  if (!reduced) window.addEventListener('pointermove', onMove, { passive: true })

  const onScrollP = (e) => {
    uniforms.uScroll.value = e.detail || 0
  }
  window.addEventListener('hero:progress', onScrollP)

  // pause when offscreen
  let running = true
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      running = entry.isIntersecting
    }, { threshold: 0 }).observe(canvas)
  }

  if (reduced) {
    uniforms.uScroll.value = 0
    renderer.render(scene, camera)
    window.addEventListener('resize', () => renderer.render(scene, camera))
    return {
      dispose() {
        renderer.dispose()
      },
    }
  }

  const clock = new THREE.Clock()
  let rafId
  function loop() {
    if (running) {
      const dt = Math.min(clock.getDelta(), 0.05)
      uniforms.uTime.value += dt
      smooth.x += (mouse.x - smooth.x) * 0.06
      smooth.y += (mouse.y - smooth.y) * 0.06
      uniforms.uMouse.value.set(smooth.x, smooth.y)
      renderer.render(scene, camera)
    }
    rafId = requestAnimationFrame(loop)
  }
  loop()

  return {
    dispose() {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', size)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('hero:progress', onScrollP)
      renderer.dispose()
    },
  }
}
