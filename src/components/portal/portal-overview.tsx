import Image from 'next/image';
import type { ReactNode } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  CircleHelp,
  FileText,
  FolderOpen,
  Layers2,
  Package,
  ReceiptText,
  Search,
  Truck,
} from 'lucide-react';
import type { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import type { FrequentProduct, PortalOrderRow } from '@/features/client-portal/orders';
import { AddUsualProduct } from './add-usual-product';
import { RecentOrders } from './recent-orders';
import { OrderActivity } from './order-activity';

type Props = {
  locale: string;
  t: Awaited<ReturnType<typeof getTranslations<'portal'>>>;
  today: Date;
  orders: PortalOrderRow[] | null;
  frequent: FrequentProduct[];
};

const tunisDay = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Africa/Tunis',
});
type FrameProps = Pick<Props, 'locale' | 'today' | 't'>;
function OverviewFrame({ locale, today, t, children }: FrameProps & { children: ReactNode }) {
  const lang = locale === 'fr' ? 'fr-FR' : locale;
  const date = new Intl.DateTimeFormat(lang, { timeZone: 'Africa/Tunis', dateStyle: 'medium' });
  const longDate = new Intl.DateTimeFormat(lang, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Tunis',
  });
  return (
    <div className="overview">
      <div className="overview-heading">
        <div>
          <p className="overview-date">
            <CalendarDays size={14} aria-hidden />
            <time dateTime={tunisDay.format(today)}>
              <span className="overview-date__long">{longDate.format(today)}</span>
              <span className="overview-date__short">{date.format(today)}</span>
            </time>
          </p>
          <h1>{t('titles.dashboard')}</h1>
        </div>
      </div>
      <div className="overview-grid">
        <section className="restock">
          <div className="restock__display" aria-hidden="true">
            <span className="restock__rings" />
            <Image
              src="/images/portal/sirafan.webp"
              width={230}
              height={318}
              sizes="(max-width: 600px) 100px, 210px"
              alt=""
              priority
              className="restock__pack restock__pack--back"
            />
            <Image
              src="/images/portal/deofresh-linge.webp"
              width={230}
              height={328}
              sizes="(max-width: 600px) 105px, 220px"
              alt=""
              priority
              className="restock__pack restock__pack--front"
            />
          </div>
          <div className="restock__copy">
            <p className="restock__label">
              <Layers2 size={15} aria-hidden />
              {t('overview.catalogue')}
            </p>
            <h2>{t('overview.restock')}</h2>
            <p className="restock__description">{t('overview.restockBody')}</p>
            <Link href="/client/commander" className="restock__action">
              {t('spending.ctaOrder')}
              <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </section>
        {children}
      </div>
    </div>
  );
}
export function OverviewPending(props: FrameProps) {
  return (
    <OverviewFrame {...props}>
      <div className="workspace-card overview-loading" role="status">
        <span className="sr-only">{props.t('overview.loading')}</span>
        <span className="pds-skeleton" />
        <span className="pds-skeleton" />
      </div>
    </OverviewFrame>
  );
}
export function PortalOverview({ locale, t, today, orders, frequent }: Props) {
  const lang = locale === 'fr' ? 'fr-FR' : locale;
  const date = new Intl.DateTimeFormat(lang, { timeZone: 'Africa/Tunis', dateStyle: 'medium' });
  const docLinks = [
    { href: '/client/devis', label: t('nav.quotes'), icon: FileText },
    { href: '/client/livraisons', label: t('deliveries.title'), icon: Truck },
    { href: '/client/factures', label: t('spending.ctaInvoices'), icon: ReceiptText },
    { href: '/client/documents', label: t('documents.eyebrow'), icon: FolderOpen },
  ];
  return (
    <OverviewFrame locale={locale} t={t} today={today}>
      <section className="workspace-card overview-docs">
        <div className="overview-cardhead">
          <span className="overview-symbol">
            <FolderOpen size={20} aria-hidden />
          </span>
          <h2>{t('overview.documents')}</h2>
        </div>
        <ul>
          {docLinks.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>
                <item.icon size={17} aria-hidden />
                {item.label}
                <ChevronRight size={15} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {frequent.length > 0 && (
        <section className="workspace-card overview-products">
          <div className="overview-cardhead">
            <h2>{t('overview.usual')}</h2>
            <Link className="overview-text-link" href="/client/commander">
              {t('usual.openCatalogue')}
              <ArrowUpRight size={15} aria-hidden />
            </Link>
          </div>
          <ul>
            {frequent.map((product) => (
              <li key={product.slug}>
                <div className="overview-product-thumb">
                  {product.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.image} alt="" loading="lazy" />
                  ) : (
                    <Package size={21} aria-hidden />
                  )}
                </div>
                <div>
                  <strong>{product.name}</strong>
                  <small>
                    {product.sku || t('dashboard.orderedTimes', { count: product.orderCount })}
                  </small>
                </div>
                {product.swiverId ? (
                  <AddUsualProduct product={product} />
                ) : (
                  <Link
                    href={{ pathname: '/client/commander', query: { q: product.name } }}
                    aria-label={t('overview.findProduct', { name: product.name })}
                  >
                    <Search size={16} aria-hidden />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <RecentOrders
        rows={
          orders?.map((o) => ({
            id: o.id,
            origin: o.origin,
            reference: o.reference,
            status: o.status,
            date: date.format(o.createdAt),
            lineCount: o.lineCount,
          })) ?? null
        }
      />

      {orders?.length ? (
        <OrderActivity statuses={orders.slice(0, 20).map((order) => order.status)} />
      ) : (
        <section className="workspace-card overview-search">
          <div className="overview-cardhead">
            <h2>{t('overview.searchTitle')}</h2>
            <Search size={18} aria-hidden />
          </div>
          <p>{t('overview.searchBody')}</p>
          <form action={`/${locale}/client/commander`} role="search" aria-label={t('nav.search')}>
            <input
              type="search"
              name="q"
              required
              aria-label={t('overview.searchHint')}
              placeholder={t('overview.searchHint')}
            />
            <button type="submit" aria-label={t('overview.searchTitle')}>
              <ArrowRight size={18} />
            </button>
          </form>
          <Link href="/client/support" className="overview-footer-link">
            <CircleHelp size={16} aria-hidden />
            {t('overview.askTeam')}
            <ArrowUpRight size={16} aria-hidden />
          </Link>
        </section>
      )}
    </OverviewFrame>
  );
}
