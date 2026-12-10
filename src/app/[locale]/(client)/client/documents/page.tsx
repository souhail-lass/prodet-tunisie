import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Download, FolderArchive, ShieldAlert } from 'lucide-react';
import { EmptyState } from '@/components/portal/empty-state';
import { PageHeader } from '@/components/portal/page-header';
import { Panel } from '@/components/portal/panel';
import { redirect } from 'next/navigation';
import { companyInfo } from '@/data/company';
import {
  ClientAuthUnavailableError,
  ForbiddenClientError,
  UnauthenticatedClientError,
  requireClientPortalAccess,
} from '@/features/client-portal/auth';
import {
  DOCUMENT_KIND_LABELS,
  type DocumentKind,
} from '@/features/client-portal/documents/constants';
import { listCustomerDocuments } from '@/features/client-portal/documents/queries';
import { assertCustomerDocumentsBucketReady } from '@/features/client-portal/documents/storage';
import { isLocale } from '@/i18n/routing';
import type { Locale } from '@/i18n/routing';
import { DocumentUploadForm } from './upload-form';
import { DocumentDownloadButton } from './document-download-button';
import { DocumentDeleteForm } from './document-delete-form';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Documents — Espace client Prodet',
    description: 'Documents partagés avec Prodet : bons de commande, factures, exports ERP.',
  };
}

type SearchParams = Record<string, string | string[] | undefined>;

export default async function ClientDocumentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<SearchParams>;
}) {
  const { locale: localeParam } = await params;
  const locale: Locale = isLocale(localeParam) ? localeParam : 'fr';
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'portal' });
  await connection();

  const access = await requireClientPortalAccess().catch((error: unknown) => {
    const preview = process.env.NODE_ENV !== 'production' && process.env.PORTAL_DEMO_MODE === '1';
    if (
      preview &&
      (error instanceof ClientAuthUnavailableError ||
        error instanceof UnauthenticatedClientError ||
        error instanceof ForbiddenClientError)
    )
      return null;
    if (error instanceof UnauthenticatedClientError)
      redirect(`/${locale}/connexion-client?next=/${locale}/client/documents`);
    throw error;
  });
  const search = searchParams ? await searchParams : {};
  const statusHint = firstParam(search.status);
  const documents = access
    ? await assertCustomerDocumentsBucketReady()
        .then(() => listCustomerDocuments(access.customer.id))
        .catch((error: unknown) => {
          console.error(
            '[portal/documents] Shared files unavailable',
            error instanceof Error ? error.name : 'UnknownError',
          );
          return null;
        })
    : null;

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader title={t('documents.title')} description={t('documents.lead')} />

      {statusHint ? <StatusBanner hint={statusHint} /> : null}

      <Panel title={t('documents.companyFiles')} padding="flush">
        <ul className="divide-border divide-y">
          {companyInfo.documents.map((file) => (
            <li key={file.id}>
              <a
                className="flex min-h-12 items-center gap-3 px-5 py-3 text-sm font-medium text-[var(--workspace-blue)] hover:underline md:px-6"
                href={file.href}
                download
              >
                <Download size={16} aria-hidden />
                {file.label}
                <span className="ms-auto text-xs text-[var(--workspace-muted)]">PDF</span>
              </a>
            </li>
          ))}
        </ul>
      </Panel>

      {documents === null ? (
        <Panel padding="normal">
          <EmptyState
            inline
            icon={<ShieldAlert className="h-4 w-4" aria-hidden />}
            title={t(access ? 'documents.disabledTitle' : 'documents.eyebrow')}
            description={t(access ? 'documents.disabledBody' : 'documents.signInBody')}
            action={
              access
                ? { label: t('overview.askTeam'), href: '/client/support' }
                : {
                    label: t('documents.signIn'),
                    href: `/connexion-client?next=/${locale}/client/documents`,
                  }
            }
          />
        </Panel>
      ) : (
        <>
          <DocumentUploadForm locale={locale} variant="page" />

          <Panel
            title={t('documents.eyebrow')}
            description={
              documents.length > 0
                ? t('documents.count', { n: documents.length })
                : t('documents.emptyList')
            }
            padding="flush"
          >
            {documents.length > 0 ? (
              <ul className="divide-border divide-y">
                {documents.map((document) => (
                  <li key={document.id} className="px-5 py-3.5 md:px-6">
                    <article className="grid items-start gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-prodet-text truncate text-[14px] font-medium">
                            {document.label || document.fileName}
                          </p>
                          <span className="border-border bg-prodet-wash text-prodet-text inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-medium">
                            {DOCUMENT_KIND_LABELS[document.kind as DocumentKind]}
                          </span>
                        </div>
                        <p className="text-muted-foreground mt-1 truncate text-[12px]">
                          {document.fileName} · {formatBytes(document.byteSize)} ·{' '}
                          {formatDate(document.createdAt)}
                          {document.uploadedByName ? ` · par ${document.uploadedByName}` : null}
                        </p>
                        {document.notes ? (
                          <p className="text-muted-foreground mt-1 line-clamp-2 text-[12px] leading-5">
                            {document.notes}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-2 md:justify-self-end">
                        <DocumentDownloadButton documentId={document.id} />
                        <DocumentDeleteForm documentId={document.id} locale={locale} />
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                inline
                icon={<FolderArchive className="h-4 w-4" aria-hidden />}
                title={t('documents.emptyTitle')}
                description={t('documents.emptyBody')}
              />
            )}
          </Panel>
        </>
      )}

      {access && (
        <p className="text-muted-foreground text-[12px] leading-5">{t('documents.privacyNote')}</p>
      )}
    </div>
  );
}

async function StatusBanner({ hint }: { hint: string }) {
  const t = await getTranslations('portal');
  const messages: Record<string, { tone: 'success' | 'error'; text: string }> = {
    deleted: { tone: 'success', text: t('documents.deleted') },
    'not-found': { tone: 'error', text: t('documents.notFound') },
    error: { tone: 'error', text: t('documents.actionFailed') },
  };
  const message = messages[hint];
  if (!message) return null;
  const className =
    message.tone === 'success'
      ? 'border-prodet-green/20 bg-prodet-green/10 text-prodet-green'
      : 'border-destructive/20 bg-destructive/10 text-destructive';
  return (
    <p
      role="status"
      className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-[12px] ${className}`}
    >
      {message.text}
    </p>
  );
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(value);
}
