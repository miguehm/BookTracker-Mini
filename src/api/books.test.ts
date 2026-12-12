import { afterEach, describe, expect, it, vi } from 'vitest'
import { kotlinHash, searchBooks, SearchError } from './books'

function jsonResponse(body: unknown, ok = true, status = 200) {
  return { ok, status, json: async () => body } as Response
}

const gutendexBody = {
  results: [
    {
      id: 345,
      title: 'Dune',
      authors: [{ name: 'Frank Herbert' }],
      subjects: ['Science fiction'],
      languages: ['en'],
      formats: { 'image/jpeg': 'https://example.com/dune.jpg', 'text/html': null },
    },
  ],
}

const openLibraryBody = {
  docs: [
    {
      key: '/works/OL123W',
      title: 'Dune Messiah',
      author_name: ['Frank Herbert'],
      subject: ['Fiction'],
      language: ['eng'],
      cover_i: 99,
    },
  ],
}

const googleBody = {
  items: [
    {
      id: 'zyTCAlFPjgYC',
      volumeInfo: {
        title: 'Children of Dune',
        authors: ['Frank Herbert'],
        categories: ['Fiction'],
        language: 'en',
        imageLinks: { thumbnail: 'http://books.google.com/cover.jpg' },
      },
    },
  ],
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('kotlinHash', () => {
  it('replica el hashCode de la JVM', () => {
    expect(kotlinHash('a')).toBe(97)
    expect(kotlinHash('abc')).toBe(96354)
    expect(kotlinHash('')).toBe(0)
  })
})

describe('searchBooks', () => {
  it('combina las tres fuentes y normaliza los campos', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url.includes('gutendex')) return Promise.resolve(jsonResponse(gutendexBody))
        if (url.includes('openlibrary')) return Promise.resolve(jsonResponse(openLibraryBody))
        return Promise.resolve(jsonResponse(googleBody))
      }),
    )

    const { results, failures } = await searchBooks('dune')

    expect(failures).toEqual([])
    expect(results).toHaveLength(3)

    const gutendex = results.find((r) => r.source === 'gutendex')
    expect(gutendex?.formats).toEqual({ 'image/jpeg': 'https://example.com/dune.jpg' })
    expect(gutendex?.id).toBe(345)

    const openLibrary = results.find((r) => r.source === 'openlibrary')
    expect(openLibrary?.id).toBe(kotlinHash('/works/OL123W') + 1_000_000)
    expect(openLibrary?.formats['image/jpeg']).toBe('https://covers.openlibrary.org/b/id/99-L.jpg')

    const google = results.find((r) => r.source === 'google')
    expect(google?.id).toBe(kotlinHash('zyTCAlFPjgYC') + 2_000_000)
    expect(google?.formats['image/jpeg']).toBe('https://books.google.com/cover.jpg')
  })

  it('tolera que una fuente falle', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url.includes('gutendex')) return Promise.resolve(jsonResponse({}, false, 503))
        if (url.includes('openlibrary')) return Promise.resolve(jsonResponse(openLibraryBody))
        return Promise.resolve(jsonResponse(googleBody))
      }),
    )

    const { results, failures } = await searchBooks('dune')

    expect(failures.map((f) => f.source)).toEqual(['gutendex'])
    expect(results).toHaveLength(2)
  })

  it('lanza si fallan las tres', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(jsonResponse({}, false, 500))))

    await expect(searchBooks('dune')).rejects.toBeInstanceOf(SearchError)
  })

  it('deduplica por título y autor', async () => {
    const duplicated = {
      results: [
        { id: 1, title: 'Dune', authors: [{ name: 'Frank Herbert' }], languages: ['en'], formats: {} },
      ],
    }
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url.includes('gutendex')) return Promise.resolve(jsonResponse(duplicated))
        if (url.includes('openlibrary')) return Promise.resolve(jsonResponse({ docs: [] }))
        return Promise.resolve(jsonResponse({ items: [] }))
      }),
    )

    const { results } = await searchBooks('dune')
    expect(results).toHaveLength(1)
  })

  it('filtra por idioma pero cae a todos los resultados si ninguno coincide', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(jsonResponse(gutendexBody))))

    const spanish = await searchBooks('dune', { language: 'es' })
    expect(spanish.results).toHaveLength(1)

    const english = await searchBooks('dune', { language: 'en' })
    expect(english.results).toHaveLength(1)
  })

  it('devuelve vacío sin consultar si la query está en blanco', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(searchBooks('   ')).resolves.toEqual({ results: [], failures: [] })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('descarta registros inválidos sin tumbar la fuente', async () => {
    const withJunk = {
      docs: [{ key: '/works/OL1W', title: 'Bueno' }, { title: 'sin key' }],
    }
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        Promise.resolve(jsonResponse(url.includes('openlibrary') ? withJunk : {})),
      ),
    )

    const { results } = await searchBooks('x')
    expect(results).toHaveLength(1)
    expect(results[0].title).toBe('Bueno')
  })
})
