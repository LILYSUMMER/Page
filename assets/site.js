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
