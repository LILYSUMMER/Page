// Progressive enhancement only: every page, link and translation works without JS.
const hero = document.querySelector('.hero')
if (hero) {
  const stills = hero.querySelectorAll('.still')
  const captions = hero.querySelectorAll('.caption a')
  const controls = hero.querySelector('.controls')
  const [previous, next] = controls.querySelectorAll('button')
  let current = 0

  function step(direction) {
    stills[current].classList.remove('current')
    captions[current].hidden = true
    current = (current + direction + stills.length) % stills.length
    stills[current].classList.add('current')
    captions[current].hidden = false
  }

  previous.addEventListener('click', () => step(-1))
  next.addEventListener('click', () => step(1))
  controls.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') step(-1)
    if (event.key === 'ArrowRight') step(1)
  })
  controls.hidden = false
}

// The chapter centres define the edit, not the scroll speed. Reversing
// direction, tabbing through links, and jumping to a year use the same path.
const passage = document.querySelector('.passage')
if (passage && CSS.supports('(clip-path: inset(0)) and (height: 100svh) and (position: sticky)')) {
  const motion = matchMedia('screen and (prefers-reduced-motion: no-preference) and (min-height: 600px)')
  const voices = [...passage.querySelectorAll('.voice')]
  const plates = [...passage.querySelectorAll('.exposure')]
  const years = [...passage.querySelectorAll('.timeline a')]
  let frame, current

  function reveal(plate, amount) {
    if (amount <= 0 || amount >= 1) {
      plate.style.clipPath = amount <= 0 ? 'inset(100% 0 0)' : ''
      plate.style.removeProperty('--waterline')
      return
    }
    // A rising, slightly uneven meniscus, followed by a thin band of light.
    const level = 100 * (1 - amount)
    const amplitude = 1.35 * Math.sin(Math.PI * amount)
    const points = []
    for (let x = 0; x <= 100; x += 2) {
      const wave = Math.sin(.09 * x + amount * 8) + .32 * Math.sin(.25 * x - amount * 12)
      points.push(`${x}% ${level + amplitude * wave}%`)
    }
    plate.style.clipPath = `polygon(${points.join(',')}, 100% 100%, 0 100%)`
    plate.style.setProperty('--waterline', `${level}%`)
  }

  function compose() {
    frame = null
    const bounds = passage.getBoundingClientRect()
    if (bounds.bottom < 0 || bounds.top > innerHeight) return
    const centres = voices.map(voice => {
      const box = voice.getBoundingClientRect()
      return box.top + box.height / 2
    })
    const style = getComputedStyle(voices[0])
    const focus = parseFloat(style.scrollMarginTop) + parseFloat(style.minHeight) / 2
    let active = 0
    for (let i = 1; i < plates.length; i++) {
      const progress = (focus - centres[i - 1]) / (centres[i] - centres[i - 1])
      if (progress >= .5) active = i
      reveal(plates[i], (progress - .16) / .68)
    }
    if (active !== current) {
      years[current]?.removeAttribute('aria-current')
      years[active].setAttribute('aria-current', 'step')
      current = active
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(compose)
  }

  function configure() {
    passage.classList.toggle('immersive', motion.matches)
    if (motion.matches) {
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', schedule)
      compose()
    } else {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
      frame = null
      plates.forEach(plate => reveal(plate, 1))
    }
  }

  motion.addEventListener('change', configure)
  configure()
}

// Optional first-party integration point. No storage or network requests.
document.addEventListener('click', event => {
  const link = event.target.closest('a')
  if (!link) return
  let action
  if (link.protocol === 'mailto:') action = 'artist_email'
  else if (link.protocol === 'tel:') action = 'artist_phone'
  else if (link.hostname === 'epispace.kr') action = 'studio_visit'
  else if (link.hostname === 'youtu.be') action = 'watch_video'
  else if (link.hasAttribute('hreflang')) action = 'change_language'
  else if (/\/work[^/]+\.html$/.test(link.pathname)) action = 'view_work'
  if (action) document.dispatchEvent(new CustomEvent('portfolio:action', {
    detail: { action, language: document.documentElement.lang },
  }))
})
