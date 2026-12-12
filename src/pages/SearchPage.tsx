import { useState, type FormEvent } from 'react'
import { Search } from 'lucide-react'
import { searchBooks, SearchError, type BookSource, type SearchResult } from '@/api/books'
import { saveBook } from '@/db/books'
import type { Book } from '@/db/schema'
import { EmptyState } from '@/components/EmptyState'

const SOURCE_LABEL: Record<BookSource, string> = {
  gutendex: 'Gutendex',
  openlibrary: 'Open Library',
  google: 'Google Books',
}

function toBook(result: SearchResult): Book {
  const { source, ...book } = result
  void source
  return book
}

export function SearchPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[] | null>(null)
  const [failures, setFailures] = useState<BookSource[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [addedIds, setAddedIds] = useState<number[]>([])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const clean = query.trim()
    if (clean.length === 0) return

    setLoading(true)
    setError(null)
    setAddedIds([])

    try {
      const outcome = await searchBooks(clean)
      setResults(outcome.results)
      setFailures(outcome.failures)
    } catch (err) {
      setError(err instanceof SearchError ? err.message : 'La búsqueda ha fallado')
      setResults(null)
      setFailures([])
    } finally {
      setLoading(false)
    }
  }

  async function handleAdd(result: SearchResult) {
    await saveBook({ ...toBook(result), dateAdded: Date.now() })
    setAddedIds((ids) => [...ids, result.id])
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-4 text-2xl font-semibold">Buscar</h1>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Título o autor"
          aria-label="Buscar libros"
          className="flex-1 rounded-lg border border-line bg-surface px-3 py-2"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-terracotta px-4 py-2 text-sm font-medium text-ink disabled:opacity-60"
        >
          {loading ? 'Buscando…' : 'Buscar'}
        </button>
      </form>

      {failures.length > 0 && (
        <p className="mt-3 rounded-lg bg-arena/40 px-3 py-2 text-sm text-ink-muted">
          Sin respuesta de: {failures.map((f) => SOURCE_LABEL[f]).join(', ')}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-arena/40 px-3 py-2 text-sm">
          {error}
        </p>
      )}

      {results !== null && results.length === 0 && !loading && (
        <div className="mt-4">
          <EmptyState title="Sin resultados" hint="Prueba con otro título o autor." />
        </div>
      )}

      {results !== null && results.length > 0 && (
        <ul className="mt-2" aria-label="Resultados">
          {results.map((result) => {
            const cover = result.formats['image/jpeg']
            const added = addedIds.includes(result.id)

            return (
              <li
                key={`${result.source}-${result.id}`}
                className="flex gap-3 border-b border-line py-3 last:border-b-0"
              >
                <div className="h-20 w-14 shrink-0 overflow-hidden rounded-md bg-arena/60">
                  {cover ? (
                    <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{result.title}</p>
                  <p className="truncate text-sm text-ink-muted">{result.authors.join(', ')}</p>
                  <span className="mt-1 inline-block rounded-full bg-arena/50 px-2 py-0.5 text-xs text-ink-muted">
                    {SOURCE_LABEL[result.source]}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleAdd(result)}
                  disabled={added}
                  className="self-center rounded-lg border border-terracotta px-3 py-1.5 text-sm text-ink disabled:opacity-60"
                >
                  {added ? 'Añadido' : 'Añadir'}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {results === null && !loading && !error && (
        <div className="mt-4">
          <EmptyState
            title="Busca en tres fuentes"
            hint="Gutendex, Open Library y Google Books, a la vez."
            action={
              <span className="inline-flex items-center gap-1 text-sm text-ink-muted">
                <Search size={14} aria-hidden /> Escribe un título y pulsa Buscar
              </span>
            }
          />
        </div>
      )}
    </div>
  )
}
