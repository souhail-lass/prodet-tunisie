import Link from 'next/link';

/**
 * Root 404. Kept outside the locale layout, so it ships its own minimal chrome
 * rather than the broken unstyled shell that used to sit here.
 */
export default function NotFound() {
  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          fontFamily: 'DM Sans, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif',
          background: '#f7f6f3',
          color: '#1a1a18',
        }}
      >
        <main style={{ maxWidth: 420, textAlign: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo/prodet-logo.svg"
            alt="Prodet"
            width={140}
            height={48}
            style={{ margin: '0 auto 28px', display: 'block', height: 40, width: 'auto' }}
          />
          <p
            style={{
              margin: 0,
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#095296',
            }}
          >
            404
          </p>
          <h1 style={{ margin: '10px 0 0', fontSize: 28, lineHeight: 1.2, fontWeight: 650 }}>
            Page introuvable
          </h1>
          <p style={{ margin: '12px 0 0', fontSize: 15, lineHeight: 1.55, color: '#6b6b67' }}>
            La page que vous recherchez n&apos;existe pas ou a été déplacée.
          </p>
          <div
            style={{
              marginTop: 28,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              alignItems: 'stretch',
            }}
          >
            <Link
              href="/fr"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: 48,
                borderRadius: 10,
                background: '#095296',
                color: '#fff',
                fontWeight: 600,
                fontSize: 15,
                textDecoration: 'none',
              }}
            >
              Retour à l&apos;accueil
            </Link>
            <Link
              href="/fr/produits/tous-les-produits"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: 48,
                borderRadius: 10,
                border: '1px solid #d8d7d3',
                background: '#fff',
                color: '#095296',
                fontWeight: 600,
                fontSize: 15,
                textDecoration: 'none',
              }}
            >
              Voir le catalogue
            </Link>
            <Link
              href="/fr/contact"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: 44,
                color: '#6b6b67',
                fontWeight: 500,
                fontSize: 14,
                textDecoration: 'none',
              }}
            >
              Nous contacter
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
