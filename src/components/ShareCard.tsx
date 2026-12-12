import type { Book } from '@/db/schema'

interface ShareCardProps {
  book: Book
  coverUrl: string | null
}

const RATING_LABELS = ['', '★', '★★', '★★★', '★★★★', '★★★★★']

/** Tarjeta 1080×1920 que se rasteriza a PNG. Estilos en px para que sea determinista. */
export function ShareCard({ book, coverUrl }: ShareCardProps) {
  return (
    <div
      style={{
        width: 1080,
        height: 1920,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 48,
        padding: 96,
        background: '#F9F5F0',
        color: '#4A4039',
        fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
        boxSizing: 'border-box',
      }}
    >
      {coverUrl ? (
        <img
          src={coverUrl}
          alt=""
          width={620}
          height={930}
          style={{ borderRadius: 24, objectFit: 'cover', boxShadow: '0 24px 60px rgba(74,64,57,0.25)' }}
        />
      ) : (
        <div
          style={{
            width: 620,
            height: 930,
            borderRadius: 24,
            background: '#E8D5C4',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 48,
            color: '#6B5D52',
          }}
        >
          Sin portada
        </div>
      )}

      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h1 style={{ fontSize: 64, lineHeight: 1.15, margin: 0, fontWeight: 600 }}>{book.title}</h1>
        <p style={{ fontSize: 36, margin: 0, color: '#6B5D52' }}>{book.authors.join(', ')}</p>

        {book.rating ? (
          <p style={{ fontSize: 44, margin: 0, letterSpacing: 6, color: '#C9A86A' }}>
            {RATING_LABELS[book.rating]}
          </p>
        ) : null}

        {book.review ? (
          <p
            style={{
              fontSize: 32,
              lineHeight: 1.5,
              margin: '24px 0 0',
              fontStyle: 'italic',
              maxWidth: 820,
            }}
          >
            «{book.review}»
          </p>
        ) : null}
      </div>

      <p style={{ position: 'absolute', bottom: 64, fontSize: 28, letterSpacing: 4, color: '#6B5D52' }}>
        BOOKTRACKER
      </p>
    </div>
  )
}
