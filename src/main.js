// (styles are loaded via <link> in index.html for styled no-JS first paint)
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollSmoother } from 'gsap/ScrollSmoother'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText)

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = window.matchMedia('(pointer: fine)').matches

/* ----------------------------------------------------------------
   Three.js hero scene — lazy-loaded so the page shell paints first
---------------------------------------------------------------- */
const canvas = document.getElementById('hero-canvas')
if (canvas) {
  import('./scene.js')
    .then(({ initScene }) => initScene(canvas))
    .catch(() => {
      canvas.style.display = 'none' // graceful fallback: CSS gradients remain
    })
}

/* ----------------------------------------------------------------
   Shared state
---------------------------------------------------------------- */
let smoother = null
let marqueeTween = null
const clamp = (v, min, max) => Math.min(Math.max(v, min), max)

/* ================================================================
   REDUCED MOTION — set final states, skip everything else
================================================================ */
if (reduced) {
  document.querySelectorAll('[data-count]').forEach((el) => {
    const raw = el.dataset.count
    const decimals = (raw.split('.')[1] || '').length
    el.textContent = parseFloat(raw).toFixed(decimals) + (el.dataset.suffix || '')
  })
}

/* ================================================================
   MOTION CONTEXT — preloader, reveals, split text, marquee…
================================================================ */
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  /* ---------- preloader → hero intro ---------- */
  const preloader = document.querySelector('.preloader')
  const preNum = document.querySelector('.preloader__num')
  document.documentElement.classList.add('is-locked')

  const counter = { v: 0 }
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
  tl.to(counter, {
    v: 100,
    duration: 1,
    ease: 'power2.inOut',
    onUpdate: () => {
      if (preNum) preNum.textContent = String(Math.round(counter.v)).padStart(3, '0')
    },
  })
    .to(preloader, { yPercent: -100, duration: 0.8, ease: 'power3.inOut' }, '+=0.15')
    .add(() => {
      document.documentElement.classList.remove('is-locked')
      if (preloader) preloader.style.display = 'none'
    })
    .from('.hero-name .line-inner', { yPercent: 115, duration: 1, stagger: 0.14 })
    .from(
      ['.hero-kicker', '.hero-role', '.hero-copy', '.hero-cta'],
      { y: 26, autoAlpha: 0, duration: 0.8, stagger: 0.09 },
      '-=0.6'
    )
    .from('.hero-foot', { autoAlpha: 0, y: 12, duration: 0.6 }, '-=0.4')
    .from('#hero-canvas', { autoAlpha: 0, duration: 1.4, ease: 'power2.out' }, '-=1.1')
    .from('.nav-inner > *', { y: -18, autoAlpha: 0, duration: 0.6, stagger: 0.07 }, '-=1.0')

  /* ---------- rotating hero role ---------- */
  const roles = ['Frontend Developer', 'WordPress Developer', 'Shopify Developer']
  const roleEl = document.getElementById('role-text')
  let roleIdx = 0
  const roleInt = setInterval(() => {
    roleIdx = (roleIdx + 1) % roles.length
    gsap.to(roleEl, {
      yPercent: -115,
      opacity: 0,
      duration: 0.28,
      ease: 'power2.in',
      onComplete: () => {
        roleEl.textContent = roles[roleIdx]
        gsap.fromTo(
          roleEl,
          { yPercent: 115, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.34, ease: 'power2.out' }
        )
      },
    })
  }, 2600)

  /* ---------- section heads: label + split-text title + sub ---------- */
  gsap.utils.toArray('.section-head').forEach((head) => {
    head.removeAttribute('data-reveal') // handled here, not by the generic reveal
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

  /* ---------- marquee (GSAP-driven; desktop adds velocity below) ---------- */
  const track = document.getElementById('marquee-track')
  if (track) {
    marqueeTween = gsap.to(track, { xPercent: -50, ease: 'none', duration: 26, repeat: -1 })
  }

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
    marqueeTween = null
  }
})

/* ================================================================
   DESKTOP CONTEXT — ScrollSmoother, hero scroll events, velocity
================================================================ */
gsap.matchMedia().add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
  smoother = ScrollSmoother.create({
    wrapper: '#smooth-wrapper',
    content: '#smooth-content',
    smooth: 1.15,
    effects: true,
    smoothTouch: 0,
  })

  /* progress bar */
  const bar = document.querySelector('.progress-bar')
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => bar && gsap.set(bar, { scaleX: self.progress }),
  })

  /* hero progress → scene camera dive */
  ScrollTrigger.create({
    trigger: '.hero',
    start: 'top top',
    end: 'bottom top',
    onUpdate: (self) =>
      window.dispatchEvent(new CustomEvent('hero:progress', { detail: self.progress })),
  })

  /* marquee reacts to scroll velocity */
  const onVel = (self) => {
    const v = self.getVelocity()
    if (marqueeTween) marqueeTween.timeScale(1 + Math.min(Math.abs(v) / 800, 3.5))
    gsap.to('#marquee-track', {
      skewX: clamp(v / 260, -7, 7),
      duration: 0.3,
      overwrite: 'auto',
    })
  }
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: onVel })

  /* smooth anchor scrolling */
  const scrollTo = (target) => {
    if (smoother) smoother.scrollTo(target, true, 'top top-=90')
  }
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href')
      if (href.length < 2) return
      e.preventDefault()
      document.body.classList.remove('nav-open')
      document.documentElement.classList.remove('is-locked')
      document.querySelector('.burger')?.setAttribute('aria-expanded', 'false')
      document.querySelector('.mobile-menu')?.setAttribute('aria-hidden', 'true')
      scrollTo(href === '#home' ? 0 : href)
    })
  })

  return () => {
    smoother?.kill()
    smoother = null
  }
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
   Nav: scrolled state + scrollspy + mobile menu (all contexts)
================================================================ */
const nav = document.querySelector('.nav')
const onNavScroll = () => nav && nav.classList.toggle('is-scrolled', window.scrollY > 40)
onNavScroll()
window.addEventListener('scroll', onNavScroll, { passive: true })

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
