import { renderToStaticMarkup } from 'react-dom/server';
import { createTranslator, NextIntlClientProvider } from 'next-intl';
import { describe, it, vi, expect } from 'vitest';
import portal from '@/messages/fr/portal.json';
import type { ClientPortalAccess } from '@/features/client-portal/auth';
import { requireClientPortalAccess } from '@/features/client-portal/auth';
import { resolveCurrentPortalSwiverIdentity } from '@/features/client-portal/swiver-identity';
import ClientAccountPage from './page';

vi.mock('next-intl/server', () => ({
  getTranslations: () =>
    createTranslator({ locale: 'fr', messages: { portal }, namespace: 'portal' }),
}));
vi.mock('@/features/client-portal/auth', () => ({ requireClientPortalAccess: vi.fn() }));
vi.mock('@/features/client-portal/swiver-identity', () => ({
  resolveCurrentPortalSwiverIdentity: vi.fn(),
}));

describe('account profile', () => {
  it('uses the signed-in company and contact when there is no ERP match and links to shared documents', async () => {
    vi.mocked(requireClientPortalAccess).mockResolvedValue({
      appUser: { fullName: 'Contact test', email: 'test@example.invalid' },
      customer: { name: 'Société de test', city: 'Tunis' },
      membership: { role: 'purchaser' },
    } as ClientPortalAccess);
    vi.mocked(resolveCurrentPortalSwiverIdentity).mockResolvedValue({
      matched: false,
      demoFallback: false,
      customer: null,
    });
    const page = await ClientAccountPage({ params: Promise.resolve({ locale: 'fr' }) });
    const html = renderToStaticMarkup(
      <NextIntlClientProvider messages={{ portal }} locale="fr" timeZone="Africa/Tunis">
        {page}
      </NextIntlClientProvider>,
    );
    expect(html).toContain('Société de test');
    expect(html).toContain('test@example.invalid');
    expect(html).toContain('Contact test');
    expect(html).toContain('Achats');
    expect(html).toContain('href="/fr/client/documents"');
    expect(html).not.toContain('href="#"');
  });
});
