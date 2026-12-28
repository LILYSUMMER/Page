// A small, transparent patch of refracted photograph per drop. The original
// still, its crop, the legibility gradients and the type stay in the DOM.
const surface = document.querySelector('.hero')
const quiet = matchMedia('(prefers-reduced-motion: reduce)')
const drops = new Set()
const width = 400
const height = 224
const radius = width / 2
const lifetime = 1450
const resolution = 4 // quarter-pixel rings
const slope = new Float32Array(radius * resolution)
let distance, frame, last

function distanceField() {
  const field = new Uint16Array(width * height)
  for (let i = 0; i < field.length; i++) {
    const dx = i % width - radius
    const dy = (Math.floor(i / width) - height / 2) * width / height
    field[i] = Math.round(Math.sqrt(dx * dx + dy * dy) * resolution)
  }
  return field
}

function photograph(img, x, y) {
  const box = img.getBoundingClientRect()
  const left = Math.round(x - box.left) - width / 2
  const top = Math.round(y - box.top) - height / 2
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.style.left = `${left}px`
  canvas.style.top = `${top}px`
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return

  // Match object-fit: cover and the art-directed percentage focal point.
  const scale = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight)
  const w = img.naturalWidth * scale
  const h = img.naturalHeight * scale
  const [px, py] = getComputedStyle(img).objectPosition.split(' ').map(parseFloat)
  ctx.drawImage(img, (box.width - w) * px / 100 - left, (box.height - h) * py / 100 - top, w, h)
  const source = ctx.getImageData(0, 0, width, height).data
  ctx.clearRect(0, 0, width, height)
  img.after(canvas)
  return { canvas, ctx, source, output: ctx.createImageData(width, height) }
}

function refract({ ctx, source, output, strength }, time) {
  // A travelling packet of waves. The leading edge spreads, slows and
  // loses energy; the short ripples behind it catch a little light.
  const front = 9 + time * (265 - 83 * time)
  const energy = strength * (1 - time) ** 1.15
  for (let ring = 0; ring < slope.length; ring++) {
    const r = ring / resolution
    const d = r - front
    const offset = (d + 12) / 30
    const envelope = Math.exp(-offset * offset)
    slope[ring] = Math.sin(d * .24) * envelope * energy * Math.min(r / 10, 1, (radius - r) / 14)
  }

  const pixels = output.data
  pixels.fill(0)
  for (let i = 0; i < distance.length; i++) {
    const ring = distance[i]
    if (ring >= slope.length || Math.abs(slope[ring]) < .01) continue
    const r = ring / resolution
    const wave = slope[ring]
    const x = i % width
    const y = Math.floor(i / width)
    const u = x + wave * 6 * (x - radius) / r
    const v = y + wave * 15 * (y - height / 2) / r
    if (u < 0 || v < 0 || u >= width - 1 || v >= height - 1) continue

    // Subpixel sampling keeps even the last, faint wave moving smoothly.
    const index = (Math.floor(v) * width + Math.floor(u)) * 4
    const fx = u - Math.floor(u)
    const fy = v - Math.floor(v)
    for (let c = 0; c < 3; c++) {
      const a = index + c
      const b = a + width * 4
      const above = source[a] + fx * (source[a + 4] - source[a])
      const below = source[b] + fx * (source[b + 4] - source[b])
      pixels[i * 4 + c] = above + fy * (below - above) + wave * 43
    }
    pixels[i * 4 + 3] = source[index + 3] * Math.min(1, Math.abs(wave) * 6)
  }
  ctx.putImageData(output, 0, 0)
}

function draw(now) {
  for (const drop of drops) {
    const time = Math.max(0, now - drop.start) / lifetime
    if (time >= 1 || !drop.canvas.closest('.current')) {
      drop.canvas.remove()
      drops.delete(drop)
    } else {
      refract(drop, time)
    }
  }
  frame = drops.size ? requestAnimationFrame(draw) : null
  if (!frame) last = null
}

function disturb(event) {
  if (quiet.matches || event.target.closest('button, a')) return
  const { clientX: x, clientY: y } = event
  const start = performance.now()
  const tap = event.type === 'pointerdown'
  if (!tap && last && (start - last.start < 240 || Math.hypot(x - last.x, y - last.y) < 32)) return
  const img = surface.querySelector('.current img')
  if (!img.naturalWidth || drops.size >= 6) return
  let patch
  try {
    patch = photograph(img, x, y)
  } catch {
    // Canvas reads can be disallowed when browsing local files.
    surface.removeEventListener('pointermove', disturb)
    surface.removeEventListener('pointerdown', disturb)
    return
  }
  if (!patch) return
  distance ??= distanceField()
  last = { start, x, y }
  drops.add({ ...patch, start, strength: tap ? 1.6 : 1.18 })
  if (!frame) frame = requestAnimationFrame(draw)
}

function clearWater() {
  cancelAnimationFrame(frame)
  frame = null
  for (const drop of drops) drop.canvas.remove()
  drops.clear()
  last = null
}

surface.addEventListener('pointermove', disturb, { passive: true })
surface.addEventListener('pointerdown', disturb, { passive: true })
quiet.addEventListener('change', clearWater)
window.addEventListener('resize', clearWater)
document.addEventListener('visibilitychange', clearWater)
