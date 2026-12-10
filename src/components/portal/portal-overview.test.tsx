// @vitest-environment jsdom
/// <reference types="vitest/jsdom" />

import { act, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createTranslator, NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import messages from '@/messages/fr/portal.json';
import { clearPortalCart } from '@/lib/portal-cart';
import type { PortalOrderRow } from '@/features/client-portal/orders';
import { PortalOverview } from './portal-overview';

const props: ComponentProps<typeof PortalOverview> = {
  t: createTranslator({ locale: 'fr', namespace: 'portal', messages: { portal: messages } }),
  locale: 'fr',
  today: new Date('2026-12-09T12:00:00Z'),
  orders: [],
  frequent: [],
};

function order(id: string, status: string): PortalOrderRow {
  return {
    id,
    reference: id,
    status,
    origin: 'portal',
    createdAt: props.today,
    lineCount: 2,
    totalTtc: null,
    cancellable: false,
    swiverPushed: true,
  };
}

describe('client overview', () => {
  let host: HTMLDivElement;
  let root: Root;
  function render(overrides: Partial<typeof props> = {}) {
    act(() =>
      root.render(
        <NextIntlClientProvider locale="fr" timeZone="Africa/Tunis" messages={{ portal: messages }}>
          <PortalOverview {...props} {...overrides} />
        </NextIntlClientProvider>,
      ),
    );
  }

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('localStorage', jsdom.window.localStorage);
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    clearPortalCart();
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  });

  it('charts the latest twenty order statuses without exposing purchase amounts', () => {
    const orders = Array.from({ length: 22 }, (_, i) => ({
      ...order(String(i), i === 0 ? 'review' : i === 1 ? 'new-status' : 'approved'),
      totalTtc: 5234.55,
    }));
    render({ orders });
    expect(host.textContent).not.toMatch(/TND|5234|Facturation mensuelle/);
    const value = host.querySelector('.order-activity__ring strong');
    expect(value?.textContent).toBe('20');
    const button = host.querySelector<HTMLButtonElement>('.order-activity__legend button')!;
    act(() => button.click());
    expect(value?.textContent).toBe('1');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('.order-activity__legend')?.textContent).toContain(
      messages.overview.unknownStatus,
    );
    act(() => button.click());
    expect(value?.textContent).toBe('20');
  });
  it('distinguishes empty history and unavailable data while keeping documents accessible', () => {
    render({ orders: null });
    expect(host.querySelector('.order-activity')).toBeNull();
    expect(host.querySelector('a[href="/fr/client/documents"]')).toBeTruthy();
    expect(host.querySelector('a[href="/fr/client/factures"]')).toBeTruthy();
    expect(host.textContent).toContain(messages.overview.ordersUnavailable);
    render({ orders: [] });
    expect(host.textContent).toContain(messages.overview.emptyOrders);
    expect(host.textContent).not.toContain(messages.overview.ordersUnavailable);
  });
  it('filters the order history before limiting it and keeps imported orders read-only', () => {
    render({
      orders: [
        { ...order('annulee', 'rejected'), lineCount: 0 },
        ...Array.from({ length: 4 }, (_, i) => order('confirmee-' + i, 'approved')),
        { ...order('importee', 'review'), origin: 'swiver' },
      ],
    });
    expect(host.querySelector('.recent-list li')?.textContent).toContain('Annulée');
    expect(host.querySelector('.recent-list li:first-child .recent-repeat')).toBeNull();
    expect(host.querySelectorAll('.recent-list li')).toHaveLength(5);
    const pending = Array.from(
      host.querySelectorAll<HTMLButtonElement>('.recent-filters button'),
    ).find((b) => b.textContent?.includes('En attente'))!;
    act(() => pending.click());
    expect(host.querySelector('.recent-list')?.textContent).toContain('importee');
    expect(host.querySelector('.recent-list a')).toBeNull();
  });
  it('adds usual products to an existing draft and searches for unmatched references', () => {
    const product = {
      slug: 'sku-a',
      sku: 'sku-a',
      swiverId: 'a',
      name: 'Produit A',
      image: null,
      unitPrice: null,
      orderCount: 3,
    };
    render({
      frequent: [
        product,
        { ...product, slug: 'b', name: 'Produit B', swiverId: 'b' },
        { ...product, slug: 'c', swiverId: null },
      ],
    });
    const [a, b] = host.querySelectorAll<HTMLButtonElement>('.overview-products button');
    act(() => a!.click());
    act(() => b!.click());
    act(() => a!.click());
    const cart = JSON.parse(localStorage.getItem('prodet.portal.cart.v1')!);
    expect(cart.qty).toEqual({ 'sku-a': 2, b: 1 });
    expect(cart.picked).toEqual(['sku-a', 'b']);
    expect(cart.extra).toHaveLength(2);
    expect(host.querySelector('.overview-products a[href*="q="]')).toBeTruthy();
  });
});
