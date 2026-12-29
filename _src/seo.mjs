// Keep the same artist, studio and work identifiers across translations.
export function structuredData({origin, url, lang, id, heading, description, artist, work, photos, local}) {
  const artistId = `${origin}#artist`
  const person = { '@type': 'Person', '@id': artistId, ...artist, url: origin }
  const site = {
    '@type': 'WebSite', '@id': `${origin}#website`, url: origin,
    name: 'Sooryun Yoon', alternateName: '윤수련', inLanguage: ['en', 'ko'],
    author: { '@id': artistId },
  }
  const page = {
    '@type': ({CV: 'ProfilePage', works: 'CollectionPage', contact: 'ContactPage'})[id] || 'WebPage',
    '@id': url + '#page', url, name: heading, description, inLanguage: lang,
    isPartOf: { '@id': site['@id'] }, about: { '@id': artistId },
  }
  const graph = [site, person, page]
  if (id === 'index' || id === 'CV') {
    page.mainEntity = { '@id': artistId }
    graph.push({
      '@type': 'Organization', '@id': 'https://epispace.kr/#studio',
      name: 'Epispace', url: 'https://epispace.kr/', founder: { '@id': artistId },
    })
  }
  if (work) {
    const film = work.id === 'work_woongdee'
    const entity = {
      '@type': film ? 'Movie' : 'CreativeWork', '@id': `${origin}${work.id}.html#work`,
      name: local(work.title), description: local(work.intro), genre: local(work.type),
      creator: { '@id': artistId },
    }
    if (/^\d{4}$/.test(work.year)) entity.dateCreated = work.year
    if (photos.length) entity.image = photos
    if (film) Object.assign(entity, {
      director: { '@id': artistId }, duration: 'PT4M20S',
      productionCompany: { '@type': 'Organization', '@id': 'https://epispace.kr/#studio', name: 'Epispace' },
    })
    page.mainEntity = { '@id': entity['@id'] }
    graph.push(entity)
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c')
}

export function imageSitemap(pages) {
  const xml = url => url.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  const entries = pages.map(({url, photos}) => [
    '  <url>',
    `    <loc>${xml(url)}</loc>`,
    ...photos.map(photo => `    <image:image><image:loc>${xml(photo)}</image:loc></image:image>`),
    '  </url>',
  ].join('\n'))
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join('\n')}
</urlset>
`
}
