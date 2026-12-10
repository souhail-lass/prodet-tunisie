import { existsSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTranslator, NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import portal from '@/messages/fr/portal.json';
import { companyInfo } from '@/data/company';
import {
  requireClientPortalAccess,
  UnauthenticatedClientError,
  type ClientPortalAccess,
} from '@/features/client-portal/auth';
import { listCustomerDocuments } from '@/features/client-portal/documents/queries';
import { assertCustomerDocumentsBucketReady } from '@/features/client-portal/documents/storage';
import DocumentsPage from './page';

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: () =>
    createTranslator({ locale: 'fr', messages: { portal }, namespace: 'portal' }),
}));
vi.mock('next/server', () => ({ connection: vi.fn() }));
vi.mock('@/features/client-portal/auth', () => ({
  UnauthenticatedClientError: class extends Error {},
  ForbiddenClientError: class extends Error {},
  ClientAuthUnavailableError: class extends Error {},
  requireClientPortalAccess: vi.fn(),
}));
vi.mock('@/features/client-portal/documents/queries', () => ({ listCustomerDocuments: vi.fn() }));
vi.mock('@/features/client-portal/documents/storage', () => ({
  assertCustomerDocumentsBucketReady: vi.fn(),
}));
vi.mock('./upload-form', () => ({ DocumentUploadForm: () => <form id="upload" /> }));
vi.mock('./document-delete-form', () => ({ DocumentDeleteForm: () => null }));
vi.mock('./document-download-button', () => ({ DocumentDownloadButton: () => null }));

async function render() {
  const page = await DocumentsPage({ params: Promise.resolve({ locale: 'fr' }) });
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="fr" timeZone="Africa/Tunis" messages={{ portal }}>
      {page}
    </NextIntlClientProvider>,
  );
}
describe('document centre', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(assertCustomerDocumentsBucketReady).mockResolvedValue(undefined);
    vi.mocked(requireClientPortalAccess).mockResolvedValue({
      customer: { id: 'company-a' },
    } as ClientPortalAccess);
    vi.mocked(listCustomerDocuments).mockResolvedValue([]);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });
  it('opens from preview and lists real company PDFs without touching private storage', async () => {
    vi.stubEnv('PORTAL_DEMO_MODE', '1');
    vi.mocked(requireClientPortalAccess).mockRejectedValue(new UnauthenticatedClientError());
    const html = await render();
    expect(html).toContain('Mes documents');
    for (const file of companyInfo.documents) {
      expect(html).toContain(file.href);
      expect(existsSync('public' + file.href)).toBe(true);
    }
    expect(html).toContain('Se connecter');
    expect(html).not.toContain('id="upload"');
    expect(assertCustomerDocumentsBucketReady).not.toHaveBeenCalled();
    expect(listCustomerDocuments).not.toHaveBeenCalled();
  });
  it('loads only the signed-in company’s files and offers upload', async () => {
    const html = await render();
    expect(listCustomerDocuments).toHaveBeenCalledWith('company-a');
    expect(html).toContain('id="upload"');
    expect(html).toContain(portal.documents.emptyTitle);
  });
  it('keeps company PDFs available when the shared directory fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(listCustomerDocuments).mockRejectedValue(new Error());
    const html = await render();
    expect(html).toContain(portal.documents.disabledTitle);
    expect(html).toContain(companyInfo.documents[0]!.href);
    expect(html).not.toContain('id="upload"');
  });
  it('requires authentication in production even with the preview flag set', async () => {
    vi.stubEnv('PORTAL_DEMO_MODE', '1');
    vi.stubEnv('NODE_ENV', 'production');
    vi.mocked(requireClientPortalAccess).mockRejectedValue(new UnauthenticatedClientError());
    await expect(render()).rejects.toThrow('NEXT_REDIRECT');
    expect(listCustomerDocuments).not.toHaveBeenCalled();
  });
});
