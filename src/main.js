// (styles are loaded via <link> in index.html for styled no-JS first paint)
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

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
   Preloader → hero intro
---------------------------------------------------------------- */
const preloader = document.querySelector('.preloader')
const preNum = document.querySelector('.preloader__num')

if (!reduced) {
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
} else if (preloader) {
  preloader.remove()
}

/* ----------------------------------------------------------------
   Nav: scrolled state + scrollspy + mobile menu
---------------------------------------------------------------- */
const nav = document.querySelector('.nav')
const onNavScroll = () => nav && nav.classList.toggle('is-scrolled', window.scrollY > 40)
onNavScroll()
window.addEventListener('scroll', onNavScroll, { passive: true })

// scrollspy
const setActive = (id) => {
  document.querySelectorAll('.nav-links a').forEach((a) => {
    a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`)
  })
}
document.querySelectorAll('main section[id]').forEach((sec) => {
  if (reduced || !('IntersectionObserver' in window)) return
  new IntersectionObserver(
    ([entry]) => entry.isIntersecting && setActive(sec.id),
    { rootMargin: '-40% 0px -55% 0px' }
  ).observe(sec)
})

// mobile menu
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

/* ----------------------------------------------------------------
   Rotating hero role
---------------------------------------------------------------- */
const roles = ['Frontend Developer', 'WordPress Developer', 'Shopify Developer']
const roleEl = document.getElementById('role-text')
if (roleEl && !reduced) {
  let idx = 0
  setInterval(() => {
    idx = (idx + 1) % roles.length
    gsap.to(roleEl, {
      yPercent: -115,
      opacity: 0,
      duration: 0.28,
      ease: 'power2.in',
      onComplete: () => {
        roleEl.textContent = roles[idx]
        gsap.fromTo(
          roleEl,
          { yPercent: 115, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.34, ease: 'power2.out' }
        )
      },
    })
  }, 2600)
}

/* ----------------------------------------------------------------
   Magnetic buttons (desktop pointers only)
---------------------------------------------------------------- */
if (!reduced && finePointer) {
  document.querySelectorAll('.magnetic').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect()
      gsap.to(el, {
        x: (e.clientX - r.left - r.width / 2) * 0.3,
        y: (e.clientY - r.top - r.height / 2) * 0.35,
        duration: 0.4,
        ease: 'power2.out',
      })
    })
    el.addEventListener('mouseleave', () =>
      gsap.to(el, { x: 0, y: 0, duration: 0.55, ease: 'elastic.out(1, 0.45)' })
    )
  })
}

/* ----------------------------------------------------------------
   Scroll reveals
---------------------------------------------------------------- */
if (!reduced) {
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
}

/* ----------------------------------------------------------------
   Stat counters
---------------------------------------------------------------- */
document.querySelectorAll('[data-count]').forEach((el) => {
  const raw = el.dataset.count
  const target = parseFloat(raw)
  const suffix = el.dataset.suffix || ''
  const decimals = (raw.split('.')[1] || '').length
  const fmt = (v) => v.toFixed(decimals) + suffix

  if (reduced) {
    el.textContent = fmt(target)
    return
  }

  const obj = { v: 0 }
  gsap.to(obj, {
    v: target,
    duration: 1.8,
    ease: 'power2.out',
    scrollTrigger: { trigger: el, start: 'top 92%', once: true },
    onUpdate: () => {
      el.textContent = fmt(obj.v)
    },
  })
})

/* ----------------------------------------------------------------
   Footer year
---------------------------------------------------------------- */
const yearEl = document.getElementById('year')
if (yearEl) yearEl.textContent = String(new Date().getFullYear())
