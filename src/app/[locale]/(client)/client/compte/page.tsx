import { ArrowUpRight, Building2, FileText, LogOut } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import {
  requireClientPortalAccess,
  UnauthenticatedClientError,
  ClientAuthUnavailableError,
  ForbiddenClientError,
} from '@/features/client-portal/auth';
import { resolveCurrentPortalSwiverIdentity } from '@/features/client-portal/swiver-identity';

export const dynamic = 'force-dynamic';

export default async function ClientAccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'portal' });
  const access = await requireClientPortalAccess().catch((error: unknown) => {
    if (
      process.env.NODE_ENV !== 'production' &&
      process.env.PORTAL_DEMO_MODE === '1' &&
      (error instanceof UnauthenticatedClientError ||
        error instanceof ClientAuthUnavailableError ||
        error instanceof ForbiddenClientError)
    )
      return null;
    throw error;
  });
  if (!access)
    return (
      <section className="workspace-card account-preview">
        <Building2 size={22} aria-hidden />
        <p>{t('account.preview')}</p>
      </section>
    );

  const identity = await resolveCurrentPortalSwiverIdentity();
  const sw = identity.matched ? identity.customer : null;
  const { customer, appUser, membership } = access;
  const role = ['owner', 'purchaser', 'viewer'].includes(membership.role)
    ? t(`account.roles.${membership.role}`)
    : undefined;
  const fields = [
    { label: t('account.fieldContact'), value: appUser.fullName },
    { label: t('account.email'), value: appUser.email },
    { label: t('account.fieldRole'), value: role },
    { label: t('swiver.phone'), value: sw?.phone || customer.phone },
    { label: t('account.fieldCity'), value: sw?.city || customer.city },
    { label: t('swiver.ref'), value: sw?.externalCode },
    { label: t('swiver.vat'), value: sw?.vatNumber },
    { label: t('swiver.address'), value: sw?.addressLine1 },
  ].filter((field) => field.value);
  return (
    <div className="account-workspace">
      <section className="workspace-card account-profile">
        <div className="account-profile__heading">
          <span className="overview-symbol">
            <Building2 size={20} aria-hidden />
          </span>
          <div>
            <p>{t('account.fieldCompany')}</p>
            <h2>{sw?.legalName || customer.displayName || customer.name}</h2>
          </div>
        </div>
        <dl>
          {fields.map((field) => (
            <div key={field.label}>
              <dt>{field.label}</dt>
              <dd>{field.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="workspace-card account-links">
        <h2>{t('account.documentsTitle')}</h2>
        <p>{t('documents.lead')}</p>
        <Link href="/client/documents" className="overview-footer-link">
          <FileText size={16} aria-hidden />
          {t('documents.eyebrow')}
          <ArrowUpRight size={16} aria-hidden />
        </Link>
        <a href={`/auth/signout?next=/${locale}/connexion-client`} className="workspace-logout">
          <LogOut size={16} aria-hidden />
          {t('account.logout')}
        </a>
      </section>
    </div>
  );
}
