// (styles are loaded via <link> in index.html for styled no-JS first paint)
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollSmoother } from 'gsap/ScrollSmoother'
import { SplitText } from 'gsap/SplitText'
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin'

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText, ScrambleTextPlugin)

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = window.matchMedia('(pointer: fine)').matches
const clamp = (v, min, max) => Math.min(Math.max(v, min), max)

/* ----------------------------------------------------------------
   Hero GLSL background — lazy-loaded so the page shell paints first
---------------------------------------------------------------- */
const shaderCanvas = document.getElementById('hero-shader')
if (shaderCanvas) {
  import('./hero-shader.js')
    .then(({ initHeroShader }) => initHeroShader(shaderCanvas))
    .catch(() => {
      shaderCanvas.style.display = 'none'
    })
}

/* ----------------------------------------------------------------
   Time-based greeting (IST — the timezone we actually live in)
---------------------------------------------------------------- */
const greetEl = document.getElementById('greet-text')
function greetingFor(hour) {
  if (hour >= 5 && hour < 12) return 'Good morning ☀️'
  if (hour >= 12 && hour < 17) return 'Good afternoon 🌤️'
  if (hour >= 17 && hour < 21) return 'Good evening ✨'
  return 'Up late? 🌙'
}
if (greetEl) {
  try {
    const istHour = parseInt(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        hour12: false,
      }).format(new Date()),
      10
    )
    greetEl.textContent = greetingFor(istHour)
  } catch {
    greetEl.textContent = greetingFor(new Date().getHours())
  }
}

/* ----------------------------------------------------------------
   Rotating hero role — scramble/decode
---------------------------------------------------------------- */
const ROLES = ['Frontend Developer', 'WordPress Developer', 'Shopify Developer']
const roleEl = document.getElementById('role-text')
let roleIdx = 0

function nextRole() {
  if (!roleEl) return
  roleIdx = (roleIdx + 1) % ROLES.length
  gsap.to(roleEl, {
    duration: 0.9,
    scrambleText: { text: ROLES[roleIdx], chars: 'upperCase', speed: 0.9 },
    ease: 'none',
  })
}

/* ================================================================
   REDUCED MOTION — final states only
================================================================ */
if (reduced) {
  document.querySelectorAll('[data-count]').forEach((el) => {
    const raw = el.dataset.count
    const decimals = (raw.split('.')[1] || '').length
    el.textContent = parseFloat(raw).toFixed(decimals) + (el.dataset.suffix || '')
  })
  const pre = document.querySelector('.preloader')
  if (pre) pre.remove()
}

/* ================================================================
   MOTION CONTEXT
================================================================ */
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  /* ---------- preloader: greeting word cycle + portrait colorize ---------- */
  const preloader = document.querySelector('.preloader')
  const preNum = document.querySelector('.preloader__num')
  const preLine = document.querySelector('.preloader__line i')
  const preImg = document.querySelector('.preloader__portrait img')
  const plWord = document.getElementById('pl-word')
  document.documentElement.classList.add('is-locked')

  /* cycle greetings — ends on a Gujarati namaste */
  const WORDS = ['HELLO', 'નમસ્તે', 'HOLA', 'BONJOUR', 'નમસ્તે']
  let wIdx = 0
  const wordInt = setInterval(() => {
    if (!plWord) {
      clearInterval(wordInt)
      return
    }
    wIdx = Math.min(wIdx + 1, WORDS.length - 1)
    gsap.to(plWord, {
      yPercent: -120,
      duration: 0.16,
      ease: 'power2.in',
      onComplete: () => {
        plWord.textContent = WORDS[wIdx]
        gsap.fromTo(plWord, { yPercent: 120 }, { yPercent: 0, duration: 0.22, ease: 'power2.out' })
      },
    })
    if (wIdx >= WORDS.length - 1) clearInterval(wordInt)
  }, 280)

  const counter = { v: 0 }
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

  tl.to(counter, {
    v: 100,
    duration: 1.1,
    ease: 'power2.inOut',
    onUpdate: () => {
      if (preNum) preNum.textContent = String(Math.round(counter.v)).padStart(3, '0')
    },
  })
    .to(preLine, { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, 0)
    /* photo comes alive as the count finishes */
    .to(preImg, { filter: 'grayscale(0%) contrast(1)', scale: 1.05, duration: 0.6, ease: 'power2.out' }, '-=0.4')
    .add(() => clearInterval(wordInt), '+=0.15')
    .to('.preloader__stage', { autoAlpha: 0, y: -30, duration: 0.45, ease: 'power2.in' }, '-=0.05')
    .to('.preloader__num', { autoAlpha: 0, duration: 0.3 }, '<')
    /* panels sweep up with a staggered seam */
    .to('.pl-panel--l', { yPercent: -101, duration: 0.85, ease: 'power4.inOut' }, '-=0.1')
    .to('.pl-panel--r', { yPercent: -101, duration: 0.85, ease: 'power4.inOut' }, '<+=0.08')
    .add(() => {
      document.documentElement.classList.remove('is-locked')
      if (preloader) preloader.style.display = 'none'
    })
    /* ---------- hero intro ---------- */
    .from('.hero-greet', { autoAlpha: 0, y: 16, duration: 0.5 }, '-=0.55')
    .from(
      '.hero-name .char',
      { yPercent: 120, rotation: 8, duration: 0.9, ease: 'power3.out', stagger: 0.045 },
      '-=0.35'
    )
    .from('.hero-role', { autoAlpha: 0, y: 16, duration: 0.5 }, '-=0.5')
    .from('.hero-copy', { autoAlpha: 0, y: 20, duration: 0.7 }, '-=0.4')
    .from('.hero-cta .btn', { autoAlpha: 0, y: 18, duration: 0.6, stagger: 0.08 }, '-=0.45')
    /* photo panel wipes in from the right edge */
    .from(
      '#hero-media',
      { clipPath: 'inset(0% 0% 0% 100% round 340px)', duration: 1.1, ease: 'power3.inOut', clearProps: 'clipPath' },
      '-=0.9'
    )
    .from('.hero-badge', { autoAlpha: 0, scale: 0.6, rotation: -40, duration: 0.7, ease: 'back.out(1.7)' }, '-=0.45')
    .from('.hero-foot', { autoAlpha: 0, y: 12, duration: 0.6 }, '-=0.5')
    .from('.nav-inner > *', { y: -18, autoAlpha: 0, duration: 0.6, stagger: 0.07 }, '-=0.9')

  /* ---------- role scramble cycle ---------- */
  const roleInt = setInterval(nextRole, 2900)

  /* ---------- hero scroll progress → shader dim ---------- */
  ScrollTrigger.create({
    trigger: '.hero',
    start: 'top top',
    end: 'bottom top',
    onUpdate: (self) =>
      window.dispatchEvent(new CustomEvent('hero:progress', { detail: self.progress })),
  })

  /* ---------- name char ripple (fine pointers) ---------- */
  if (finePointer) {
    const nameEl = document.querySelector('.hero-name')
    const chars = nameEl ? nameEl.querySelectorAll('.char') : []
    if (nameEl && chars.length) {
      let raf = null
      let mx = 0
      const applyWave = () => {
        raf = null
        chars.forEach((ch) => {
          const r = ch.getBoundingClientRect()
          const d = Math.abs(mx - (r.left + r.width / 2))
          const lift = Math.exp(-(d * d) / (2 * 120 * 120)) * -16
          gsap.to(ch, { y: lift, duration: 0.3, overwrite: 'auto', ease: 'power2.out' })
        })
      }
      nameEl.addEventListener('pointermove', (e) => {
        mx = e.clientX
        if (!raf) raf = requestAnimationFrame(applyWave)
      })
      nameEl.addEventListener('pointerleave', () => {
        gsap.to(chars, { y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)', overwrite: 'auto' })
      })
    }

    /* ---------- photo panel mouse parallax ---------- */
    const media = document.getElementById('hero-media')
    const mediaImg = media ? media.querySelector('img') : null
    const badgeEl = document.querySelector('.hero-badge')
    if (media && mediaImg) {
      const mX = gsap.quickTo(mediaImg, 'x', { duration: 0.7, ease: 'power2.out' })
      const mY = gsap.quickTo(mediaImg, 'y', { duration: 0.7, ease: 'power2.out' })
      const bX = gsap.quickTo(badgeEl, 'x', { duration: 0.7, ease: 'power2.out' })
      const bY = gsap.quickTo(badgeEl, 'y', { duration: 0.7, ease: 'power2.out' })
      const hero = document.querySelector('.hero')
      hero?.addEventListener('pointermove', (e) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1
        const ny = (e.clientY / window.innerHeight) * 2 - 1
        mX(nx * 12)
        mY(ny * 8)
        bX(nx * -6)
        bY(ny * -4)
      })
    }
  }

  /* ---------- generic scroll reveals ---------- */
  gsap.utils.toArray('[data-reveal]').forEach((el) => {
    gsap.from(el, {
      y: 38,
      autoAlpha: 0,
      duration: 0.9,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    })
  })
  gsap.utils.toArray('[data-reveal-stagger]').forEach((group) => {
    gsap.from(Array.from(group.children), {
      y: 34,
      autoAlpha: 0,
      duration: 0.8,
      ease: 'power3.out',
      stagger: 0.08,
      scrollTrigger: { trigger: group, start: 'top 86%', once: true },
    })
  })

  /* ---------- section heads: split-text titles ---------- */
  gsap.utils.toArray('.section-head').forEach((head) => {
    head.removeAttribute('data-reveal')
    const label = head.querySelector('.section-label')
    const sub = head.querySelector('.section-sub')
    const title = head.querySelector('.section-title')
    const tlh = gsap.timeline({
      scrollTrigger: { trigger: head, start: 'top 85%', once: true },
    })
    if (label) tlh.from(label, { y: 24, autoAlpha: 0, duration: 0.6 })
    if (title) {
      try {
        const split = SplitText.create(title, { type: 'words,chars', mask: 'chars' })
        tlh.from(
          split.chars,
          { yPercent: 115, duration: 0.7, stagger: 0.016, ease: 'power3.out' },
          label ? '-=0.35' : 0
        )
      } catch {
        tlh.from(title, { y: 30, autoAlpha: 0, duration: 0.7 }, '-=0.3')
      }
    }
    if (sub) tlh.from(sub, { y: 18, autoAlpha: 0, duration: 0.6 }, '-=0.4')
  })

  /* ---------- marquee ---------- */
  const track = document.getElementById('marquee-track')
  const marqueeTween = track
    ? gsap.to(track, { xPercent: -50, ease: 'none', duration: 26, repeat: -1 })
    : null

  /* ---------- stat counters ---------- */
  document.querySelectorAll('[data-count]').forEach((el) => {
    const raw = el.dataset.count
    const target = parseFloat(raw)
    const suffix = el.dataset.suffix || ''
    const decimals = (raw.split('.')[1] || '').length
    const obj = { v: 0 }
    gsap.to(obj, {
      v: target,
      duration: 1.8,
      ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 92%', once: true },
      onUpdate: () => {
        el.textContent = obj.v.toFixed(decimals) + suffix
      },
    })
  })

  return () => {
    clearInterval(roleInt)
  }
})

/* ================================================================
   DESKTOP CONTEXT — smoother, progress, velocity, anchors
================================================================ */
gsap.matchMedia().add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
  const smoother = ScrollSmoother.create({
    wrapper: '#smooth-wrapper',
    content: '#smooth-content',
    smooth: 1.15,
    effects: true,
    smoothTouch: 0,
  })

  const bar = document.querySelector('.progress-bar')
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => bar && gsap.set(bar, { scaleX: self.progress }),
  })

  const track = document.getElementById('marquee-track')
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      const v = self.getVelocity()
      if (track) {
        gsap.to(track, {
          skewX: clamp(v / 260, -7, 7),
          duration: 0.3,
          overwrite: 'auto',
        })
      }
    },
  })

  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href')
      if (href.length < 2) return
      e.preventDefault()
      document.body.classList.remove('nav-open')
      document.documentElement.classList.remove('is-locked')
      document.querySelector('.burger')?.setAttribute('aria-expanded', 'false')
      document.querySelector('.mobile-menu')?.setAttribute('aria-hidden', 'true')
      smoother.scrollTo(href === '#home' ? 0 : href, true, 'top top-=90')
    })
  })

  return () => smoother.kill()
})

/* ================================================================
   FINE-POINTER CONTEXT — cursor, tilt, magnetic, work preview
================================================================ */
gsap.matchMedia().add('(pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
  /* ---------- custom cursor ---------- */
  const dot = document.querySelector('.cursor-dot')
  const ring = document.querySelector('.cursor-ring')
  if (dot && ring) {
    document.documentElement.classList.add('custom-cursor')
    const setDotX = gsap.quickSetter(dot, 'x', 'px')
    const setDotY = gsap.quickSetter(dot, 'y', 'px')
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.35, ease: 'power3.out' })
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.35, ease: 'power3.out' })
    let shown = false

    window.addEventListener('pointermove', (e) => {
      if (!shown) {
        shown = true
        gsap.to([dot, ring], { opacity: 1, duration: 0.3 })
      }
      setDotX(e.clientX)
      setDotY(e.clientY)
      ringX(e.clientX)
      ringY(e.clientY)
    }, { passive: true })

    document.addEventListener('mouseleave', () => {
      shown = false
      gsap.to([dot, ring], { opacity: 0, duration: 0.3 })
    })

    const hoverSel = 'a, button, [data-tilt]'
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(hoverSel)) ring.classList.add('is-hover')
    })
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(hoverSel)) ring.classList.remove('is-hover')
    })
    window.addEventListener('pointerdown', () => ring.classList.add('is-press'))
    window.addEventListener('pointerup', () => ring.classList.remove('is-press'))
  }

  /* ---------- 3D tilt cards ---------- */
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    const qx = gsap.quickTo(card, 'rotationX', { duration: 0.45, ease: 'power2.out' })
    const qy = gsap.quickTo(card, 'rotationY', { duration: 0.45, ease: 'power2.out' })
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width
      const py = (e.clientY - r.top) / r.height
      gsap.to(card, { transformPerspective: 750, duration: 0.45 })
      qx((0.5 - py) * 7)
      qy((px - 0.5) * 9)
    })
    card.addEventListener('mouseleave', () => {
      qx(0)
      qy(0)
    })
  })

  /* ---------- magnetic buttons ---------- */
  document.querySelectorAll('.magnetic').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power2.out' })
    const my = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power2.out' })
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect()
      mx((e.clientX - r.left - r.width / 2) * 0.3)
      my((e.clientY - r.top - r.height / 2) * 0.35)
    })
    el.addEventListener('mouseleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.55, ease: 'elastic.out(1, 0.45)' })
    })
  })

  /* ---------- floating work preview ---------- */
  const preview = document.querySelector('.work-preview')
  const list = document.querySelector('.work-list')
  if (preview && list && window.innerWidth > 1100) {
    document.documentElement.classList.add('has-work-preview')
    const thumb = preview.querySelector('.wp-thumb')
    const titleEl = preview.querySelector('.wp-title')
    const px = gsap.quickTo(preview, 'x', { duration: 0.4, ease: 'power3.out' })
    const py = gsap.quickTo(preview, 'y', { duration: 0.4, ease: 'power3.out' })
    const pr = gsap.quickTo(preview, 'rotation', { duration: 0.4, ease: 'power2.out' })
    let lastX = 0

    window.addEventListener('pointermove', (e) => {
      const flipX = e.clientX + 340 > window.innerWidth
      const flipY = e.clientY + 180 > window.innerHeight
      px(flipX ? e.clientX - 330 : e.clientX + 28)
      py(flipY ? e.clientY - 150 : e.clientY + 22)
      pr(clamp((e.clientX - lastX) * 0.35, -7, 7))
      lastX = e.clientX
    }, { passive: true })

    list.querySelectorAll('.work-row').forEach((row) => {
      row.addEventListener('mouseenter', () => {
        const link = row.querySelector('.work-link')
        if (!link) return
        const palette = link.dataset.palette || '0'
        thumb.className = `wp-thumb wp-thumb--${palette}`
        thumb.dataset.letter = (link.dataset.title || 'A').charAt(0)
        titleEl.textContent = link.dataset.title || ''
        gsap.to(preview, { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out' })
      })
    })
    list.addEventListener('mouseleave', () => {
      gsap.to(preview, { opacity: 0, scale: 0.92, duration: 0.25, ease: 'power2.in' })
    })

    return () => document.documentElement.classList.remove('has-work-preview')
  }
})

/* ================================================================
   NAV — scrolled state, smart hide/show, scrollspy, mobile menu
================================================================ */
const nav = document.querySelector('.nav')
let lastScroll = window.scrollY
let navVisible = true

function updateNav() {
  const y = window.scrollY
  if (nav) nav.classList.toggle('is-scrolled', y > 40)

  if (!document.body.classList.contains('nav-open')) {
    if (y > 160 && y > lastScroll + 6 && navVisible) {
      navVisible = false
      nav?.classList.add('is-hidden')
    } else if ((y < lastScroll - 6 || y < 160) && !navVisible) {
      navVisible = true
      nav?.classList.remove('is-hidden')
    }
  }
  lastScroll = y
}
updateNav()
window.addEventListener('scroll', updateNav, { passive: true })

const setActive = (id) => {
  document.querySelectorAll('.nav-links a').forEach((a) => {
    a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`)
  })
}
document.querySelectorAll('main section[id]').forEach((sec) => {
  if (!('IntersectionObserver' in window)) return
  new IntersectionObserver(
    ([entry]) => entry.isIntersecting && setActive(sec.id),
    { rootMargin: '-40% 0px -55% 0px' }
  ).observe(sec)
})

const burger = document.querySelector('.burger')
const mobileMenu = document.querySelector('.mobile-menu')
if (burger && mobileMenu) {
  const toggle = (open) => {
    document.body.classList.toggle('nav-open', open)
    burger.setAttribute('aria-expanded', String(open))
    mobileMenu.setAttribute('aria-hidden', String(!open))
    document.documentElement.classList.toggle('is-locked', open)
    if (open) nav?.classList.remove('is-hidden')
  }
  burger.addEventListener('click', () => toggle(!document.body.classList.contains('nav-open')))
  mobileMenu.querySelectorAll('a').forEach((a, i) => {
    a.setAttribute('data-idx', `0${i + 1}`)
    a.addEventListener('click', () => toggle(false))
  })
}

/* ================================================================
   Footer year
================================================================ */
const yearEl = document.getElementById('year')
if (yearEl) yearEl.textContent = String(new Date().getFullYear())
