'use client';

import { useState } from 'react';
import { ArrowUpRight, Package, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { orderStatuses } from '@/features/client-portal/order-status';

type Row = {
  id: string;
  origin: 'portal' | 'swiver';
  reference: string;
  status: string;
  date: string;
  lineCount: number;
};
const filters = ['all', 'review', 'confirmed'] as const;

export function RecentOrders({ rows }: { rows: Row[] | null }) {
  const t = useTranslations('portal');
  const [filter, setFilter] = useState<(typeof filters)[number]>('all');
  const groups = {
    all: rows ?? [],
    review: rows?.filter((row) => row.status === 'review') ?? [],
    confirmed: rows?.filter((row) => row.status === 'approved' || row.status === 'exported') ?? [],
  };
  const visible = groups[filter].slice(0, 5);
  return (
    <section className="workspace-card recent-orders">
      <div className="overview-cardhead">
        <h2>{t('dashboard.recentOrders')}</h2>
        <Link className="overview-text-link" href="/client/commandes">
          {t('dashboard.seeAll')}
          <ArrowUpRight size={15} aria-hidden />
        </Link>
      </div>
      {rows && rows.length > 0 && (
        <div className="recent-filters" role="group" aria-label={t('dashboard.colStatus')}>
          {filters.map((f) => (
            <button type="button" key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {t(`orders.tabs.${f}`)}
              <small>{groups[f].length}</small>
            </button>
          ))}
        </div>
      )}
      {visible.length ? (
        <ul className="recent-list">
          {visible.map((row) => {
            const status = orderStatuses[row.status];
            return (
              <li key={row.id}>
                <span className="recent-list__icon">
                  <Package size={17} aria-hidden />
                </span>
                <div className="recent-list__detail">
                  {row.origin === 'portal' ? (
                    <Link href={`/client/commandes/${row.id}`}>{row.reference}</Link>
                  ) : (
                    <strong>{row.reference}</strong>
                  )}
                  <small>
                    {row.date}
                    {row.lineCount > 0 && <> · {t('overview.items', { count: row.lineCount })}</>}
                  </small>
                </div>
                <span className={`order-state order-state--${status?.tone ?? 'neutral'}`}>
                  {status ? t(`orders.status.${status.key}`) : t('overview.unknownStatus')}
                </span>
                {row.origin === 'portal' && row.lineCount > 0 && (
                  <Link
                    href={{ pathname: '/client/commander', query: { from: row.id } }}
                    className="recent-repeat"
                    aria-label={t('overview.repeat', { ref: row.reference })}
                    title={t('dashboard.reorder')}
                  >
                    <RotateCcw size={15} aria-hidden />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="recent-empty" role="status">
          <span>
            <Package size={28} strokeWidth={1.35} aria-hidden />
          </span>
          <strong>
            {t(
              !rows
                ? 'overview.ordersUnavailable'
                : rows.length
                  ? 'orders.emptyCategory'
                  : 'overview.emptyOrders',
            )}
          </strong>
          {rows?.length === 0 && <p>{t('overview.emptyBody')}</p>}
        </div>
      )}
    </section>
  );
}
