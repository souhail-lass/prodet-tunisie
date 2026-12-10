import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { PortalOverview, OverviewPending } from '@/components/portal/portal-overview';
import {
  UnauthenticatedClientError,
  ClientAuthUnavailableError,
} from '@/features/client-portal/auth';
import { listMyFrequentProducts, listMyOrders } from '@/features/client-portal/orders';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'portal' });
  return { title: t('titles.dashboard') };
}

export default async function ClientDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'portal' });
  const frame = { locale, t, today: new Date() };
  return (
    <Suspense fallback={<OverviewPending {...frame} />}>
      <AccountOverview {...frame} />
    </Suspense>
  );
}

async function AccountOverview(frame: React.ComponentProps<typeof OverviewPending>) {
  const [orders, frequent] = await Promise.all([
    listMyOrders({ includeSwiverSaleOrders: true, excludeQuoteRequests: true }).catch(
      (error: unknown) => {
        if (
          process.env.NODE_ENV !== 'production' &&
          process.env.PORTAL_DEMO_MODE === '1' &&
          (error instanceof UnauthenticatedClientError ||
            error instanceof ClientAuthUnavailableError)
        )
          return [];
        return null;
      },
    ),
    listMyFrequentProducts(4).catch(() => []),
  ]);
  return <PortalOverview {...frame} orders={orders} frequent={frequent} />;
}
