import Link from 'next/link';

export default function OfflineFallbackPage() {
  return (
    <main
      style={{
        minHeight: '70vh',
        background: '#050505',
        color: '#f5f5f5',
        display: 'grid',
        placeItems: 'center',
        padding: '24px',
      }}
    >
      <div
        style={{
          maxWidth: '480px',
          width: '100%',
          background: '#0c0c0c',
          border: '1px solid #242424',
          borderLeft: '3px solid #a3e635',
          borderRadius: '12px',
          padding: '24px',
        }}
      >
        <p style={{ margin: '0 0 6px', color: '#a3e635', fontSize: '0.75rem', fontWeight: 700 }}>
          OFFLINE MODE
        </p>
        <h1 style={{ margin: '0 0 10px', fontSize: '1.4rem' }}>You are offline right now</h1>
        <p style={{ margin: '0 0 18px', color: '#b5b5b5', fontSize: '0.92rem' }}>
          Previously cached CommandAtlas routes and saved PNG cheat cards remain available.
        </p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link
            href="/"
            style={{
              background: '#a3e635',
              color: '#050505',
              fontWeight: 700,
              padding: '8px 14px',
              borderRadius: '8px',
              textDecoration: 'none',
            }}
          >
            Back to Home
          </Link>
          <Link
            href="/roadmaps"
            style={{
              background: '#000000',
              color: '#f5f5f5',
              border: '1px solid #333333',
              padding: '8px 14px',
              borderRadius: '8px',
              textDecoration: 'none',
            }}
          >
            Open Roadmaps
          </Link>
        </div>
      </div>
    </main>
  );
}
