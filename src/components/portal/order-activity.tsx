'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { orderStatuses } from '@/features/client-portal/order-status';

const stages = [
  { key: 'review', color: '#3975c7' },
  { key: 'parsing', color: '#80a3c2' },
  { key: 'confirmed', color: '#27978a' },
  { key: 'closed', color: '#154e63' },
  { key: 'cancelled', color: '#8f9ca6' },
  { key: 'unknown', color: '#766a8e' },
] as const;

export function OrderActivity({ statuses }: { statuses: string[] }) {
  const t = useTranslations('portal');
  const [selected, select] = useState<string | null>(null);
  const counts = new Map<string, number>();
  for (const status of statuses) {
    const key = orderStatuses[status]?.key ?? 'unknown';
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const segments = stages.filter((stage) => counts.has(stage.key));
  let offset = 0;
  const gradient = segments.map(({ key, color }) => {
    const start = offset;
    offset += (counts.get(key)! / statuses.length) * 100;
    return `${selected && key !== selected ? '#e5ebee' : color} ${start}% ${offset}%`;
  });
  const label = (key: string) =>
    t(key === 'unknown' ? 'overview.unknownStatus' : `orders.status.${key}`);
  return (
    <section className="workspace-card order-activity">
      <div className="overview-cardhead">
        <h2>{t('overview.activity')}</h2>
      </div>
      <p>{t('overview.activityWindow', { count: statuses.length })}</p>
      <div className="order-activity__body">
        <div
          className="order-activity__ring"
          aria-hidden="true"
          style={{ backgroundImage: `conic-gradient(${gradient.join(', ')})` }}
        >
          <div>
            <strong>{selected ? counts.get(selected) : statuses.length}</strong>
            <small>{selected ? label(selected) : t('overview.activityTotal')}</small>
          </div>
        </div>
        <div className="order-activity__legend" role="group" aria-label={t('dashboard.colStatus')}>
          {segments.map(({ key, color }) => (
            <button
              key={key}
              type="button"
              aria-pressed={selected === key}
              onClick={() => select(selected === key ? null : key)}
            >
              <i aria-hidden="true" style={{ backgroundColor: color }} />
              {label(key)} <strong>{counts.get(key)}</strong>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
