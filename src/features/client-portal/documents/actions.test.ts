import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requireClientPortalAccess, type ClientPortalAccess } from '../auth';
import { consumeRateLimit } from '@/lib/rate-limit';
import { getCustomerDocumentSignedUrlAction, uploadCustomerDocumentAction } from './actions';
import { findCustomerDocumentForOwner, type CustomerDocumentRecord } from './queries';
import { assertCustomerDocumentsBucketReady, createCustomerDocumentSignedUrl } from './storage';
import { MAX_DOCUMENT_BYTES } from './constants';

vi.mock('../auth', () => ({ requireClientPortalAccess: vi.fn() }));
vi.mock('@/lib/rate-limit', () => ({ consumeRateLimit: vi.fn() }));
vi.mock('./queries', () => ({ findCustomerDocumentForOwner: vi.fn() }));
vi.mock('./storage', () => ({
  assertCustomerDocumentsBucketReady: vi.fn(),
  createCustomerDocumentSignedUrl: vi.fn(),
}));

const input = { documentId: '3fc1aac5-577a-4634-830c-fba8e32890c2' };
describe('shared document transfers', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(requireClientPortalAccess).mockResolvedValue({
      customer: { id: 'company-a' },
      appUser: { id: 'user-a' },
    } as ClientPortalAccess);
  });
  it('requests a signed attachment only for a file belonging to the signed-in company', async () => {
    vi.mocked(findCustomerDocumentForOwner).mockResolvedValue(null);
    await expect(getCustomerDocumentSignedUrlAction(input)).resolves.toMatchObject({
      ok: false,
      error: 'not-found',
    });
    expect(findCustomerDocumentForOwner).toHaveBeenCalledWith({
      ...input,
      customerId: 'company-a',
    });
    expect(createCustomerDocumentSignedUrl).not.toHaveBeenCalled();
    vi.mocked(findCustomerDocumentForOwner).mockResolvedValue({
      storagePath: 'company-a/file.pdf',
      fileName: 'Bon.pdf',
      id: input.documentId,
      customerId: 'company-a',
      kind: 'purchase_order',
    } as CustomerDocumentRecord);
    vi.mocked(createCustomerDocumentSignedUrl).mockResolvedValue(
      'https://example.invalid/download',
    );
    await expect(getCustomerDocumentSignedUrlAction(input)).resolves.toMatchObject({
      ok: true,
      url: 'https://example.invalid/download',
    });
    expect(createCustomerDocumentSignedUrl).toHaveBeenCalledWith('company-a/file.pdf', {
      downloadFileName: 'Bon.pdf',
    });
  });
  it('rejects oversized files before writing to storage', async () => {
    vi.mocked(consumeRateLimit).mockResolvedValue({ ok: true, retryAfterMs: 0 });
    const data = new FormData();
    data.set('kind', 'other');
    data.set(
      'file',
      new File([new Uint8Array(MAX_DOCUMENT_BYTES + 1)], 'large.pdf', { type: 'application/pdf' }),
    );
    await expect(uploadCustomerDocumentAction(data)).resolves.toEqual({
      ok: false,
      error: 'too-large',
    });
    expect(assertCustomerDocumentsBucketReady).not.toHaveBeenCalled();
  });
});
